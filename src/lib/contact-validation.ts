import { normalizePhone } from './excel-parser'

// ---------------------------------------------------------------------------
// Validation + flagging for the pre-save review table.
//
// The goal isn't to block the save — the user is the final authority — it's to
// surface likely mistakes so they can sanity-check the whole batch at a glance
// instead of reading every row.
// ---------------------------------------------------------------------------

export type RowInput = {
  key: string
  fullname: string
  phones: string[]
}

export type RowFlags = {
  missingPhone: boolean
  missingName: boolean
  invalidPhone: boolean
  duplicate: boolean
}

export type ReviewSummary = {
  total: number
  missingPhone: number
  missingName: number
  invalid: number
  duplicates: number
}

export function rowHasFlag(f: RowFlags): boolean {
  return f.missingPhone || f.missingName || f.invalidPhone || f.duplicate
}

/**
 * Computes per-row flags for the whole set. Duplicates are detected across the
 * entire batch (a normalized phone shared by more than one row), so the
 * result depends on the full list, not a single row.
 */
export function validateRows(rows: RowInput[]): Map<string, RowFlags> {
  const phoneCounts = new Map<string, number>()

  for (const r of rows) {
    for (const raw of r.phones) {
      const p = normalizePhone(raw.trim())
      if (p) phoneCounts.set(p, (phoneCounts.get(p) ?? 0) + 1)
    }
  }

  const out = new Map<string, RowFlags>()
  for (const r of rows) {
    const nonEmptyPhones = r.phones.map((p) => p.trim()).filter(Boolean)

    const dupPhone = nonEmptyPhones.some((p) => {
      const np = normalizePhone(p)
      return np !== null && (phoneCounts.get(np) ?? 0) > 1
    })

    out.set(r.key, {
      missingPhone: nonEmptyPhones.length === 0,
      missingName: r.fullname.trim() === '',
      invalidPhone: nonEmptyPhones.some((p) => normalizePhone(p) === null),
      duplicate: dupPhone,
    })
  }
  return out
}

export function summarize(flags: Map<string, RowFlags>): ReviewSummary {
  let missingPhone = 0
  let missingName = 0
  let invalid = 0
  let duplicates = 0
  for (const f of flags.values()) {
    if (f.missingPhone) missingPhone++
    if (f.missingName) missingName++
    if (f.invalidPhone) invalid++
    if (f.duplicate) duplicates++
  }
  return { total: flags.size, missingPhone, missingName, invalid, duplicates }
}
