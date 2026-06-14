// Hebrew copy for the pre-save review table, kept in one place like
// data-error-copy.ts / alert-labels.ts.

export const REVIEW_COPY = {
  title: 'בדיקת רשומות לפני שמירה',
  subtitle:
    'בדקו שהנתונים נאספו כראוי. אין צורך לעבור על כל שם וטלפון — מספיק לוודא שהאיסוף תקין בכללותו ולתקן טעויות בולטות.',
  aiDisabledNotice:
    'עיבוד ה-AI מבוטל כעת, ולכן לא בוצעה חילוץ אוטומטי. ניתן להוסיף ולערוך רשומות ידנית לפני השמירה.',
  empty: 'אין רשומות. הוסיפו רשומה ידנית כדי להמשיך.',
  colIndex: '#',
  colName: 'שם מלא',
  colId: 'תעודת זהות',
  colPhones: 'טלפונים',
  colActions: 'פעולות',
  addRow: '+ הוסף רשומה',
  addPhone: '+ הוסף טלפון',
  removePhone: 'הסר',
  removeRow: 'מחק שורה',
  confirm: 'אישור ושמירה',
  cancel: 'ביטול',
  committing: 'שומר...',
  namePlaceholder: 'הוסף שם',
  idPlaceholder: 'הוסף ת״ז',
  phonePlaceholder: 'הוסף טלפון',
  summary: {
    total: 'סה״כ רשומות',
    missingPhone: 'ללא טלפון',
    missingNameAndId: 'ללא שם וגם ת״ז',
    duplicates: 'כפילויות',
    invalid: 'פורמט לא תקין',
  },
} as const
