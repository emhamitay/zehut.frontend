import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { WarningIcon } from '../icons'
import type { Contact } from '@/lib/api'
import { normalizeId, normalizePhone } from '@/lib/excel-parser'
import {
  rowHasFlag,
  summarize,
  validateRows,
  type RowInput,
} from '@/lib/contact-validation'
import { REVIEW_COPY as C } from '@/lib/review-copy'

// ---------------------------------------------------------------------------
// Editable review table shown between parsing and commit. The user confirms
// the collected data is correct — fixing the occasional mistake inline,
// deleting bad rows, adding missed ones — before anything is saved. When AI is
// off this is also the manual-entry rescue path (start from an empty/partial
// table and type rows by hand).
// ---------------------------------------------------------------------------

type ReviewPhoneRow = { key: string; value: string }
type ReviewRow = {
  key: string
  fullname: string
  nationalId: string
  phones: ReviewPhoneRow[]
}

// Stable React identity for rows/phones, mirroring CitizenDetail's genKey.
function genKey(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function toReviewRow(c: Contact): ReviewRow {
  return {
    key: genKey(),
    fullname: c.fullname ?? '',
    nationalId: c.id ?? '',
    phones: c.phone.map((value) => ({ key: genKey(), value })),
  }
}

function toContacts(rows: ReviewRow[]): Contact[] {
  return rows.map((r) => ({
    fullname: r.fullname.trim() || null,
    id: r.nationalId.trim() || null,
    phone: r.phones.map((p) => p.value.trim()).filter(Boolean),
  }))
}

function toRowInputs(rows: ReviewRow[]): RowInput[] {
  return rows.map((r) => ({
    key: r.key,
    fullname: r.fullname,
    nationalId: r.nationalId,
    phones: r.phones.map((p) => p.value),
  }))
}

// Identifies the single cell currently being edited across the whole table.
// `field` is 'fullname' | 'nationalId' | `phone:${phoneKey}`.
type EditTarget = { rowKey: string; field: string }

/**
 * Renders a focused input seeded with the cell's current text. Lives only while
 * the cell is being edited, so a fresh `useState` + `autoFocus` is exactly the
 * "click → type" behavior we want. Enter / blur commit, Esc reverts.
 */
function CellEditor({
  initial,
  placeholder,
  onCommit,
  onCancel,
}: {
  initial: string
  placeholder: string
  onCommit: (value: string) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState(initial)
  return (
    <input
      autoFocus
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onCommit(draft)
        } else if (e.key === 'Escape') {
          e.preventDefault()
          onCancel()
        }
      }}
      onBlur={() => onCommit(draft)}
      className="w-full rounded-md border border-ring bg-background px-2 py-1 text-sm outline-none focus:border-ring"
    />
  )
}

/**
 * Single-click-to-edit cell: shows text (or a muted placeholder when empty),
 * swaps to a {@link CellEditor} on click. Invalid values are tinted red.
 */
function EditableCell({
  value,
  placeholder,
  editing,
  invalid,
  onStartEdit,
  onCommit,
  onCancel,
}: {
  value: string
  placeholder: string
  editing: boolean
  invalid?: boolean
  onStartEdit: () => void
  onCommit: (value: string) => void
  onCancel: () => void
}) {
  if (editing) {
    return (
      <CellEditor
        initial={value}
        placeholder={placeholder}
        onCommit={onCommit}
        onCancel={onCancel}
      />
    )
  }
  return (
    <button
      type="button"
      onClick={onStartEdit}
      className={`w-full rounded-md px-2 py-1 text-right text-sm hover:bg-muted/50 ${
        value ? '' : 'text-muted-foreground'
      } ${invalid ? 'font-medium text-red-700' : ''}`}
    >
      {value || placeholder}
    </button>
  )
}

function SummaryBadge({
  label,
  count,
  tone,
}: {
  label: string
  count: number
  tone: 'red' | 'amber'
}) {
  if (count === 0) return null
  const cls =
    tone === 'red'
      ? 'border-red-300 bg-red-50 text-red-800'
      : 'border-amber-300 bg-amber-50 text-amber-800'
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label}: {count}
    </span>
  )
}

export default function ReviewTable({
  initial,
  aiDisabled,
  committing,
  onConfirm,
  onCancel,
}: {
  initial: Contact[]
  aiDisabled: boolean
  committing: boolean
  onConfirm: (contacts: Contact[]) => void
  onCancel: () => void
}) {
  const [rows, setRows] = useState<ReviewRow[]>(() => initial.map(toReviewRow))
  const [editing, setEditing] = useState<EditTarget | null>(null)

  const flagsByRow = useMemo(() => validateRows(toRowInputs(rows)), [rows])
  const summary = useMemo(() => summarize(flagsByRow), [flagsByRow])

  const isEditing = (rowKey: string, field: string) =>
    editing?.rowKey === rowKey && editing.field === field
  const startEdit = (rowKey: string, field: string) =>
    setEditing({ rowKey, field })
  const stopEdit = () => setEditing(null)

  function updateField(
    rowKey: string,
    field: 'fullname' | 'nationalId',
    value: string,
  ) {
    setRows((rs) => rs.map((r) => (r.key === rowKey ? { ...r, [field]: value } : r)))
    stopEdit()
  }

  function updatePhone(rowKey: string, phoneKey: string, value: string) {
    setRows((rs) =>
      rs.map((r) =>
        r.key === rowKey
          ? {
              ...r,
              phones: r.phones.map((p) =>
                p.key === phoneKey ? { ...p, value } : p,
              ),
            }
          : r,
      ),
    )
    stopEdit()
  }

  function addPhone(rowKey: string) {
    const phoneKey = genKey()
    setRows((rs) =>
      rs.map((r) =>
        r.key === rowKey
          ? { ...r, phones: [...r.phones, { key: phoneKey, value: '' }] }
          : r,
      ),
    )
    startEdit(rowKey, `phone:${phoneKey}`)
  }

  function removePhone(rowKey: string, phoneKey: string) {
    setRows((rs) =>
      rs.map((r) =>
        r.key === rowKey
          ? { ...r, phones: r.phones.filter((p) => p.key !== phoneKey) }
          : r,
      ),
    )
  }

  function removeRow(rowKey: string) {
    setRows((rs) => rs.filter((r) => r.key !== rowKey))
  }

  function addRow() {
    const rowKey = genKey()
    setRows((rs) => [
      ...rs,
      { key: rowKey, fullname: '', nationalId: '', phones: [] },
    ])
    startEdit(rowKey, 'fullname')
  }

  // Guard against piling up blank rows: disable "add row" while the last row is
  // still empty, mirroring CitizenDetail's lastRowEmpty.
  const lastRowEmpty =
    rows.length > 0 &&
    (() => {
      const last = rows[rows.length - 1]
      return (
        last.fullname.trim() === '' &&
        last.nationalId.trim() === '' &&
        last.phones.every((p) => p.value.trim() === '')
      )
    })()

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{C.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{C.subtitle}</p>
      </div>

      {aiDisabled && (
        <div
          role="note"
          className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/95 px-4 py-3 text-amber-950 shadow-sm ring-1 ring-amber-200/60"
        >
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 ring-1 ring-amber-200">
            <WarningIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm leading-6">{C.aiDisabledNotice}</p>
        </div>
      )}

      {/* Summary header — counts + flagged badges */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-card/50 px-4 py-3 text-sm">
        <span className="font-medium">
          {C.summary.total}: {summary.total}
        </span>
        <SummaryBadge
          label={C.summary.missingPhone}
          count={summary.missingPhone}
          tone="amber"
        />
        <SummaryBadge
          label={C.summary.missingNameAndId}
          count={summary.missingNameAndId}
          tone="red"
        />
        <SummaryBadge
          label={C.summary.duplicates}
          count={summary.duplicates}
          tone="red"
        />
        <SummaryBadge
          label={C.summary.invalid}
          count={summary.invalid}
          tone="red"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-slate-300 bg-slate-50 text-right text-slate-700">
              <th className="w-8 px-2 py-2 text-center">{C.colIndex}</th>
              <th className="px-3 py-2">{C.colName}</th>
              <th className="px-3 py-2">{C.colId}</th>
              <th className="px-3 py-2">{C.colPhones}</th>
              <th className="w-24 px-3 py-2 text-center">{C.colActions}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-6 text-center text-sm text-slate-500"
                >
                  {C.empty}
                </td>
              </tr>
            )}
            {rows.map((row, i) => {
              const flags = flagsByRow.get(row.key)
              const flagged = flags ? rowHasFlag(flags) : false
              const idInvalid =
                row.nationalId.trim() !== '' &&
                normalizeId(row.nationalId.trim()) === null
              return (
                <tr
                  key={row.key}
                  className={
                    flagged
                      ? 'border-b border-red-200 bg-red-50'
                      : 'border-b border-slate-100'
                  }
                >
                  <td className="px-2 py-2 text-center align-top text-xs text-slate-400">
                    {i + 1}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <EditableCell
                      value={row.fullname}
                      placeholder={C.namePlaceholder}
                      editing={isEditing(row.key, 'fullname')}
                      onStartEdit={() => startEdit(row.key, 'fullname')}
                      onCommit={(v) => updateField(row.key, 'fullname', v)}
                      onCancel={stopEdit}
                    />
                  </td>
                  <td className="px-3 py-2 align-top">
                    <EditableCell
                      value={row.nationalId}
                      placeholder={C.idPlaceholder}
                      editing={isEditing(row.key, 'nationalId')}
                      invalid={idInvalid}
                      onStartEdit={() => startEdit(row.key, 'nationalId')}
                      onCommit={(v) => updateField(row.key, 'nationalId', v)}
                      onCancel={stopEdit}
                    />
                  </td>
                  <td className="px-3 py-2 align-top">
                    <div className="space-y-1">
                      {row.phones.map((p) => {
                        const phoneInvalid =
                          p.value.trim() !== '' &&
                          normalizePhone(p.value.trim()) === null
                        return (
                          <div key={p.key} className="flex items-center gap-1">
                            <div className="flex-1">
                              <EditableCell
                                value={p.value}
                                placeholder={C.phonePlaceholder}
                                editing={isEditing(row.key, `phone:${p.key}`)}
                                invalid={phoneInvalid}
                                onStartEdit={() =>
                                  startEdit(row.key, `phone:${p.key}`)
                                }
                                onCommit={(v) => updatePhone(row.key, p.key, v)}
                                onCancel={stopEdit}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => removePhone(row.key, p.key)}
                            >
                              {C.removePhone}
                            </Button>
                          </div>
                        )
                      })}
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => addPhone(row.key)}
                      >
                        {C.addPhone}
                      </Button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-center align-top">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-destructive hover:bg-destructive/5"
                      onClick={() => removeRow(row.key)}
                    >
                      {C.removeRow}
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addRow}
          disabled={lastRowEmpty}
        >
          {C.addRow}
        </Button>
      </div>

      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={committing}>
          {C.cancel}
        </Button>
        <Button
          type="button"
          onClick={() => onConfirm(toContacts(rows))}
          disabled={committing}
        >
          {committing ? C.committing : C.confirm}
        </Button>
      </div>
    </div>
  )
}
