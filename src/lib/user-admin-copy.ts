// Centralized Hebrew copy for the user-management delete / deactivate flow.
// Kept in one place (like data-error-copy.ts) so the tone stays consistent and
// non-technical staff get plain, calm explanations.

export const INACTIVE_SUFFIX = ' (לא פעיל)'

// Appends a "(inactive)" marker to a creator's name when their account has been
// deactivated, so a citizen still linked to their contact page keeps the credit.
export function withInactiveMark(username: string, active: boolean): string {
  return active ? username : `${username}${INACTIVE_SUFFIX}`
}

// ─── Simple delete (no contact pages) ────────────────────────────────────────

export const SIMPLE_DELETE_TITLE = 'מחיקת משתמש'
export function simpleDeleteBody(username: string): string {
  return `האם למחוק את המשתמש "${username}"? לא ניתן לבטל פעולה זו.`
}

// ─── Warning dialog (user has contact pages) ─────────────────────────────────

export const DELETE_DIALOG_TITLE = 'למשתמש זה יש דפי קשר'

export function deleteDialogBody(username: string, pageCount: number): string {
  return (
    `מחיקת החשבון "${username}" תמחק לצמיתות את כל דפי הקשר שיצר ` +
    `(${pageCount}). אנשי הקשר שבדפים אלו יוסרו מהשיוך, וצוות אחר יצטרך לטפל ` +
    `באזרחים שהופיעו בדפי הקשר שנמחקו.`
  )
}

export const DELETE_DIALOG_DEACTIVATE_HINT =
  'כדי לשמור את דפי הקשר, ניתן במקום זאת להשבית את החשבון. השבתה מסתירה את ' +
  'המשתמש מהרשימות וחוסמת התחברות, אך דפי הקשר נשמרים ושם המשתמש מתפנה לשימוש חוזר.'

export const DEACTIVATE_BUTTON = 'השבת חשבון'
export const DELETE_BUTTON = 'מחק לצמיתות'
export const CANCEL_BUTTON = 'ביטול'

// ─── Type-to-confirm step ────────────────────────────────────────────────────

export const CONFIRM_DELETE_TITLE = 'אישור מחיקה לצמיתות'

export function confirmDeleteBody(pageCount: number): string {
  return (
    `פעולה זו תמחק את החשבון ואת ${pageCount} דפי הקשר שיצר. לא ניתן לבטל אותה.`
  )
}

export function confirmDeletePrompt(username: string): string {
  return `כדי לאשר, הקלד/י את שם המשתמש "${username}":`
}

export const CONFIRM_DELETE_BUTTON = 'מחק'
