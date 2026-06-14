import { Fragment, useCallback, useEffect, useState } from 'react'
import AppLayout from '../components/layout/AppLayout'
import { UserPicker } from '../components/UserPicker'
import {
  generateContactPage,
  getContactPage,
  listContactPages,
  type AuthUser,
  type ContactPage,
  type ContactPageEntry,
  type ContactPageSummary,
  type CrossPageWarning,
} from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { Button } from '@/components/ui/button'

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('he-IL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

type EntryGroup =
  | { kind: 'single'; entry: ContactPageEntry }
  | { kind: 'pair'; groupId: string; entries: ContactPageEntry[] }

function groupEntries(entries: ContactPageEntry[]): EntryGroup[] {
  const pairMap = new Map<string, ContactPageEntry[]>()
  for (const e of entries) {
    if (e.pairGroupId) {
      const list = pairMap.get(e.pairGroupId) ?? []
      list.push(e)
      pairMap.set(e.pairGroupId, list)
    }
  }

  const groups: EntryGroup[] = []
  const seenPairs = new Set<string>()
  for (const e of entries) {
    if (!e.pairGroupId) {
      groups.push({ kind: 'single', entry: e })
    } else if (!seenPairs.has(e.pairGroupId)) {
      seenPairs.add(e.pairGroupId)
      groups.push({
        kind: 'pair',
        groupId: e.pairGroupId,
        entries: pairMap.get(e.pairGroupId) ?? [],
      })
    }
  }
  return groups
}

// ─── table sub-components ────────────────────────────────────────────────────

function WarningNote({
  w,
  owner,
}: {
  w: CrossPageWarning
  owner: ContactPageEntry
}) {
  const ownerName = owner.fullname ?? 'אדם ללא שם'
  const otherName = w.otherFullname ?? 'אדם ללא שם'
  return (
    <tr className="bg-red-50 text-xs print:bg-red-50">
      <td className="border-b border-red-100 py-1 text-center align-top text-base font-bold leading-tight text-red-500">
        ↑
      </td>
      <td
        colSpan={4}
        className="border-b border-r-2 border-red-100 border-r-red-300 px-3 py-1.5 text-red-800"
      >
        <span className="font-semibold">שגיאת נתונים עבור {ownerName}</span>
        <span className="text-red-400"> (הרשומה שמעליה ↑)</span>
        {' — '}
        אותו נתון רשום גם אצל <strong>{otherName}</strong>
        {w.otherNationalId ? ` (ת.ז. ${w.otherNationalId})` : ''}, המופיע
        בדף&nbsp;#{w.otherPageNumber} של{' '}
        <strong>{w.otherCreatedByUsername}</strong>. סביר שאחד הנתונים הוקלד
        בטעות — יש לתקן באחד הצדדים.
      </td>
    </tr>
  )
}

function EntryRow({
  entry,
  num,
  isPair = false,
}: {
  entry: ContactPageEntry
  num: number
  isPair?: boolean
}) {
  const rowCls = isPair
    ? 'border-b border-amber-200 bg-amber-50/40 print:bg-amber-50'
    : 'border-b border-slate-100'
  return (
    <Fragment>
      <tr className={rowCls}>
        <td className="w-8 px-2 py-2 text-center text-xs text-slate-400">{num}</td>
        <td className="px-3 py-2 font-medium">{entry.fullname ?? '—'}</td>
        <td className="px-3 py-2 font-mono text-slate-700">{entry.nationalId ?? '—'}</td>
        <td className="px-3 py-2 text-slate-700">{entry.phones.join(' / ') || '—'}</td>
        <td className="px-3 py-2 text-center text-slate-300">□</td>
      </tr>
      {entry.crossPageWarnings.map((w, wi) => (
        <WarningNote key={wi} w={w} owner={entry} />
      ))}
    </Fragment>
  )
}

function PageTable({ entries }: { entries: ContactPageEntry[] }) {
  const groups = groupEntries(entries)
  let counter = 0

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b-2 border-slate-300 bg-slate-50 text-right text-slate-700 print:bg-slate-100">
          <th className="w-8 px-2 py-2 text-center">#</th>
          <th className="px-3 py-2">שם מלא</th>
          <th className="px-3 py-2">תעודת זהות</th>
          <th className="px-3 py-2">טלפון</th>
          <th className="w-10 px-3 py-2 text-center">✓</th>
        </tr>
      </thead>
      {groups.map((group, gi) => {
        if (group.kind === 'single') {
          const num = ++counter
          return (
            <tbody key={gi}>
              <EntryRow entry={group.entry} num={num} />
            </tbody>
          )
        }

        const start = counter + 1
        counter += group.entries.length
        return (
          <tbody key={gi}>
            <tr className="bg-amber-100 print:bg-amber-100">
              <td
                colSpan={5}
                className="border-t-2 border-amber-400 px-3 py-1 text-xs font-semibold text-amber-800"
              >
                ⚠️ שגיאת נתונים בין שתי הרשומות הבאות — יש לתקן את השדה המתנגש
              </td>
            </tr>
            {group.entries.map((entry, ei) => (
              <EntryRow key={entry.personId} entry={entry} num={start + ei} isPair />
            ))}
            <tr className="bg-amber-100 print:bg-amber-100">
              <td colSpan={5} className="border-b-2 border-amber-400 py-0.5" />
            </tr>
          </tbody>
        )
      })}
    </table>
  )
}

// ─── detail view ─────────────────────────────────────────────────────────────

function PageDetail({
  page,
  onBack,
}: {
  page: ContactPage
  onBack: () => void
}) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Button variant="outline" size="sm" onClick={onBack}>
          ← חזרה לרשימה
        </Button>
        <Button size="sm" onClick={() => window.print()}>
          הדפס
        </Button>
      </div>

      <div className="mb-4 text-center">
        <h2 className="text-xl font-bold">דף קשר #{page.pageNumber}</h2>
        <p className="text-sm text-slate-500">
          עונה: {page.season} · {formatDate(page.createdAt)}
        </p>
      </div>

      {page.entries.length === 0 ? (
        <p className="text-slate-500">אין רשומות בדף זה.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white print:border-0">
          <PageTable entries={page.entries} />
        </div>
      )}
    </div>
  )
}

// ─── generate panel ───────────────────────────────────────────────────────────

function GeneratePanel({
  currentUser,
  onGenerate,
  generating,
}: {
  currentUser: AuthUser | null
  onGenerate: (targetUserId?: string) => void
  generating: boolean
}) {
  const [forCurrentUser, setForCurrentUser] = useState(true)
  const [targetUser, setTargetUser] = useState<AuthUser | null>(null)

  function handleGenerate() {
    if (forCurrentUser) {
      onGenerate()
    } else if (targetUser) {
      onGenerate(targetUser.id)
    }
  }

  const canGenerate = forCurrentUser || targetUser !== null

  return (
    <div className="rounded-lg border border-border/70 bg-card/50 p-4 space-y-3">
      <div className="text-sm font-medium text-slate-700">צור דף קשר חדש</div>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={forCurrentUser}
          onChange={(e) => {
            setForCurrentUser(e.target.checked)
            if (e.target.checked) setTargetUser(null)
          }}
          className="h-4 w-4 rounded border-border accent-primary"
        />
        <span className="text-sm">
          צור עבור המשתמש הנוכחי
          {currentUser && (
            <span className="mr-1 text-slate-500">({currentUser.username})</span>
          )}
        </span>
      </label>

      {!forCurrentUser && (
        <div className="space-y-1">
          <label className="text-xs text-slate-500">בחר משתמש</label>
          <UserPicker
            value={targetUser}
            onChange={setTargetUser}
            placeholder="הקלד שם משתמש..."
          />
        </div>
      )}

      <Button
        onClick={handleGenerate}
        disabled={generating || !canGenerate}
        size="sm"
      >
        {generating ? 'יוצר דף...' : '+ צור'}
      </Button>
    </div>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function ContactSheets() {
  const { user: currentUser } = useAuth()
  const [pages, setPages] = useState<ContactPageSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [activePage, setActivePage] = useState<ContactPage | null>(null)
  const [generating, setGenerating] = useState(false)
  const [loadingPage, setLoadingPage] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showGeneratePanel, setShowGeneratePanel] = useState(false)

  // "View as" state
  const [viewCurrentUser, setViewCurrentUser] = useState(true)
  const [viewUser, setViewUser] = useState<AuthUser | null>(null)

  const effectiveViewUserId = viewCurrentUser ? currentUser?.id : viewUser?.id

  const loadList = useCallback(async () => {
    if (!effectiveViewUserId) return
    setLoading(true)
    try {
      const list = await listContactPages(
        viewCurrentUser ? undefined : effectiveViewUserId,
      )
      setPages(list)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [effectiveViewUserId, viewCurrentUser])

  useEffect(() => {
    void loadList()
  }, [loadList])

  async function onGenerate(targetUserId?: string) {
    setError(null)
    setGenerating(true)
    try {
      const page = await generateContactPage(targetUserId)
      setActivePage(page)
      setShowGeneratePanel(false)
      void loadList()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  async function onSelectPage(id: string) {
    setError(null)
    setLoadingPage(true)
    try {
      const page = await getContactPage(id)
      setActivePage(page)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoadingPage(false)
    }
  }

  if (activePage) {
    return (
      <AppLayout title="דפי קשר">
        <PageDetail page={activePage} onBack={() => setActivePage(null)} />
      </AppLayout>
    )
  }

  const viewingUsername = viewCurrentUser
    ? currentUser?.username
    : viewUser?.username

  return (
    <AppLayout title="דפי קשר">
      <div className="space-y-4">
        {/* View-as selector */}
        <div className="rounded-lg border border-border/70 bg-card/50 p-4 space-y-3">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={viewCurrentUser}
              onChange={(e) => {
                setViewCurrentUser(e.target.checked)
                if (e.target.checked) setViewUser(null)
              }}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span className="text-sm font-medium">
              הראה דפי קשר של המשתמש הנוכחי
              {currentUser && (
                <span className="mr-1 font-normal text-slate-500">
                  ({currentUser.username})
                </span>
              )}
            </span>
          </label>

          {!viewCurrentUser && (
            <div className="space-y-1">
              <label className="text-xs text-slate-500">בחר משתמש להצגה</label>
              <UserPicker
                value={viewUser}
                onChange={(u) => {
                  setViewUser(u)
                }}
                placeholder="הקלד שם משתמש..."
                className="max-w-xs"
              />
            </div>
          )}
        </div>

        {/* List header */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {loading
              ? ''
              : !effectiveViewUserId && !viewCurrentUser
                ? 'בחר משתמש להצגת הדפים שלו'
                : pages.length === 0
                  ? `אין דפי קשר${viewingUsername ? ` עבור ${viewingUsername}` : ''}.`
                  : `${pages.length} דפים${viewingUsername ? ` של ${viewingUsername}` : ''}`}
          </p>
          <Button
            variant={showGeneratePanel ? 'outline' : 'default'}
            size="sm"
            onClick={() => setShowGeneratePanel((v) => !v)}
          >
            {showGeneratePanel ? 'סגור' : '+ צור דף קשר חדש'}
          </Button>
        </div>

        {/* Generate panel */}
        {showGeneratePanel && (
          <GeneratePanel
            currentUser={currentUser}
            onGenerate={onGenerate}
            generating={generating}
          />
        )}

        {error && (
          <div role="alert" className="text-sm text-destructive">
            {error}
          </div>
        )}

        {loading || loadingPage ? (
          <p className="text-sm text-slate-500">טוען...</p>
        ) : effectiveViewUserId && pages.length > 0 ? (
          <ul className="divide-y divide-border/70 rounded-lg border border-border/70 bg-card/50">
            {pages.map((p) => (
              <li
                key={p.id}
                className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm transition-colors hover:bg-muted/40"
                onClick={() => void onSelectPage(p.id)}
              >
                <div className="space-y-0.5">
                  <div className="font-medium">דף #{p.pageNumber}</div>
                  <div className="text-xs text-slate-500">
                    עונה: {p.season} · {formatDate(p.createdAt)}
                  </div>
                </div>
                <span className="text-xs text-slate-400">פתח ←</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </AppLayout>
  )
}
