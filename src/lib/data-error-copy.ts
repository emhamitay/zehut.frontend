import type { Alert, ConflictDetail } from './api'
import { DATA_ERROR_LABEL } from './alert-labels'

// Hebrew copy for the שגיאת נתונים (data error) UX. One place, one set of
// phrases — everywhere the user reads about a collision they read it
// through this module.
//
// There is exactly one real situation now: two citizens sharing a phone.
// So there is one message, naming BOTH people and stating the real-world
// reason.

export const DATA_ERROR_HEADER = 'שגיאות נתונים'
export const DATA_ERROR_EMPTY = 'אין שגיאות נתונים פתוחות.'
export const EDIT_ACTION_LABEL = 'ערוך'
export const SAVE_MODAL_CLOSE_LABEL = 'הבנתי, אחזור לתיקון'

// Only phones bear a uniqueness constraint now, so the only field a data
// error ever points at is the phone.
export type CollidingField = 'phone'

// Citizen-detail anchor for the data-errors section. CitizensSearch
// links to `#data-errors` when the user clicks a hit's badge.
export const DATA_ERROR_ANCHOR = 'data-errors'

export function describeOtherSide(other: { fullname: string | null }): string {
  return other.fullname?.trim() || 'אדם ללא שם'
}

// The one-line "what's wrong", naming both citizens. `self` is the person
// whose surface the message is rendered on; `other` is the citizen on the
// far side of the collision.
export function headline(
  self: string | null,
  other: string | null,
  value: string,
): string {
  const a = describeOtherSide({ fullname: self })
  const b = describeOtherSide({ fullname: other })
  return `אותו מספר טלפון (${value}) רשום אצל ${a} ואצל ${b}.`
}

const EXPLANATION =
  'שני אנשים שונים לא אמורים לחלוק מספר טלפון — סביר שאחד המספרים הוקלד בטעות. בדקו ותקנו.'

export function dataErrorExplanation(): string {
  return EXPLANATION
}

// The "other side" of a data error: always a live citizen now (both rows
// of a collision exist as their own records).
export type OtherSide = {
  fullname: string | null
  phones: string[]
  personId: string | null
}

export function resolveOtherSide(alert: Alert): OtherSide {
  const rp = alert.relatedPerson
  return {
    fullname: rp?.fullname ?? null,
    phones: rp?.phones ?? [],
    personId: rp?.id ?? null,
  }
}

function collidingValueOf(alert: Alert): string {
  if (alert.collidingValue) return alert.collidingValue
  const other = resolveOtherSide(alert)
  return other.phones[0] ?? '—'
}

// Everything a DataErrorRow needs to render, derived once from the alert.
export type DataErrorParts = {
  label: string
  headline: string
  explanation: string
  other: OtherSide
  otherName: string
}

export function describeDataError(
  alert: Alert,
  selfPersonName: string | null,
): DataErrorParts {
  const other = resolveOtherSide(alert)
  const otherName = describeOtherSide({ fullname: other.fullname })
  const value = collidingValueOf(alert)
  return {
    label: DATA_ERROR_LABEL,
    headline: headline(selfPersonName, other.fullname, value),
    explanation: EXPLANATION,
    other,
    otherName,
  }
}

// ─── Save-collision modal (the 422 case) ─────────────────────────────────────

export function saveCollisionTitle(): string {
  return 'לא ניתן לשמור — נמצאה שגיאת נתונים'
}

export function saveCollisionLine(
  detail: ConflictDetail,
  selfPersonName: string | null,
): string {
  const value = detail.collidingValue ?? detail.otherPerson.phones[0] ?? '—'
  return headline(selfPersonName, detail.otherPerson.fullname, value)
}

export function saveCollisionExplanation(): string {
  return `${EXPLANATION} אנא בדקו את הערך שהוקלד ותקנו אותו כדי לשמור.`
}

// Used to focus / highlight the offending field after the user dismisses
// the save-collision modal. Always the phone now.
export function fieldsToHighlight(): CollidingField[] {
  return ['phone']
}

// ─── Inline-on-field note (citizen edit form) ────────────────────────────────

// What to show on the form's colliding phone, inline next to the input.
// Uses the server-supplied `collidingValue` so the inline note points at
// the actual offending value, not a guess like `relatedPerson.phones[0]`.
export function inlineFieldNote(alert: Alert): string {
  const side = resolveOtherSide(alert)
  const other = describeOtherSide({ fullname: side.fullname })
  const value = collidingValueOf(alert)
  return `מתנגש עם ${other}: ${value}`
}
