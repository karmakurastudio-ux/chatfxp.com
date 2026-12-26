export interface ExploreItem {
  id: string;
  title: string;
  description: string;
  category: string;
  actionLabel: string;
  actionHref: string;
  sourceUrl?: string;
  sourceLabel?: string;
}

export const EXPLORE_ITEMS: ExploreItem[] = [
  {
    id: 'item-1',
    title: 'קטגוריה ראשונה',
    description: 'תיאור קצר בשורה אחת להצגת המודול הראשון בפורטל.',
    category: 'כללי',
    actionLabel: 'לצפייה בפרטים',
    actionHref: '/explore',
  },
  {
    id: 'item-2',
    title: 'עדכונים ומקורות',
    description: 'תיאור תמציתי לתוכן מתעדכן ממקור חיצוני מאומת.',
    category: 'עדכונים',
    actionLabel: 'פתח סקירה',
    actionHref: '/explore/features',
    sourceUrl: 'https://example.com/feed',
    sourceLabel: 'מקור לדוגמה',
  },
  {
    id: 'item-3',
    title: 'כלים שימושיים',
    description: 'תיאור קצר לכלי עזר זמין ישירות מהדפדפן.',
    category: 'כלים',
    actionLabel: 'הפעל תצוגה',
    actionHref: '/explore/features',
  },
  {
    id: 'item-4',
    title: 'מידע ותשתית',
    description: 'תיאור קצר למידע טכני ולמקור הנתונים המצורף.',
    category: 'טכנולוגיה',
    actionLabel: 'למידע נוסף',
    actionHref: '/explore/technology',
    sourceUrl: 'https://example.com/docs',
    sourceLabel: 'תיעוד מקור',
  },
];
