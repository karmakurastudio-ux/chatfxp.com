import type { ChatMessage, ChatRoom, PublicProfile } from '../types/portal';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import { findDatingSeedProfile, isDatingSeedProfileUid } from '../data/datingSeedProfiles';

/**
 * In-House Simulated Social Loop Engine (Zero Firestore Quota Burn).
 * Powers instant Hebrew contextual auto-replies in DMs, persistent local simulated
 * conversations, and mutual dating matches with personalized opening messages.
 */

const SIM_DM_ROOMS_KEY = 'chatfxp_sim_dm_rooms_v1';
const SIM_DM_MESSAGES_KEY = 'chatfxp_sim_dm_messages_v1';
const SIM_MATCHES_KEY = 'chatfxp_sim_dating_matches_v1';
const SIM_REPLY_CURSOR_KEY = 'chatfxp_sim_reply_cursor_v1';

export const SIM_DM_PREFIX = 'sim_dm_';

export function isSimulatedProfileUid(uid?: string | null): boolean {
  return (typeof uid === 'string' && uid.startsWith('sim-user-')) || isDatingSeedProfileUid(uid);
}

export function isSimulatedDmRoomId(roomId?: string | null): boolean {
  return typeof roomId === 'string' && roomId.startsWith(SIM_DM_PREFIX);
}

export function getSimDmRoomId(targetUid: string): string {
  return `${SIM_DM_PREFIX}${targetUid}`;
}

export function getSimTargetUidFromRoomId(roomId: string): string | null {
  if (!isSimulatedDmRoomId(roomId)) return null;
  return roomId.slice(SIM_DM_PREFIX.length) || null;
}

export function findSimulatedProfile(uid: string): PublicProfile | undefined {
  return SYSTEM_SIMULATED_PROFILES_50.find((p) => p.uid === uid) || findDatingSeedProfile(uid);
}

export interface LocalSimMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  createdAtMs: number;
}

export interface LocalSimRoomMeta {
  id: string;
  targetUid: string;
  targetName: string;
  targetAvatar: string;
  lastMessageText: string;
  lastMessageAtMs: number;
  unreadCount: number;
  matchKind?: 'romantic' | 'friendly' | 'super' | 'dm';
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSimDmRooms(): Record<string, LocalSimRoomMeta> {
  return readJson<Record<string, LocalSimRoomMeta>>(SIM_DM_ROOMS_KEY, {});
}

export function saveSimDmRooms(rooms: Record<string, LocalSimRoomMeta>): void {
  writeJson(SIM_DM_ROOMS_KEY, rooms);
}

export function loadSimDmMessagesMap(): Record<string, LocalSimMessage[]> {
  return readJson<Record<string, LocalSimMessage[]>>(SIM_DM_MESSAGES_KEY, {});
}

export function saveSimDmMessagesMap(map: Record<string, LocalSimMessage[]>): void {
  writeJson(SIM_DM_MESSAGES_KEY, map);
}

export function loadSimMatchesSet(): Set<string> {
  const arr = readJson<string[]>(SIM_MATCHES_KEY, []);
  return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
}

export function saveSimMatchesSet(set: Set<string>): void {
  writeJson(SIM_MATCHES_KEY, Array.from(set));
}

export function simRoomsToChatRooms(
  roomsMap: Record<string, LocalSimRoomMeta>,
  currentUid: string,
): ChatRoom[] {
  return Object.values(roomsMap)
    .sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs)
    .map((meta) => ({
      id: meta.id,
      type: 'direct',
      name: meta.targetName,
      topic: 'direct',
      isPublic: false,
      participantIds: [currentUid, meta.targetUid],
      lastMessageText: meta.lastMessageText,
      lastMessageAt: new Date(meta.lastMessageAtMs).toISOString(),
      createdBy: currentUid,
    }));
}

export function localMessagesToChatMessages(list: LocalSimMessage[]): ChatMessage[] {
  return list.map((m) => ({
    id: m.id,
    roomId: m.roomId,
    senderId: m.senderId,
    senderName: m.senderName,
    senderAvatar: m.senderAvatar,
    text: m.text,
    createdAt: new Date(m.createdAtMs).toISOString(),
  }));
}

function nextCursor(uid: string): number {
  const cursors = readJson<Record<string, number>>(SIM_REPLY_CURSOR_KEY, {});
  const val = (cursors[uid] || 0) + 1;
  cursors[uid] = val;
  writeJson(SIM_REPLY_CURSOR_KEY, cursors);
  return val;
}

/**
 * Generates a warm, authentic, contextual Hebrew reply tailored to the exact
 * persona of the simulated profile and what the user just wrote.
 */
export function generateContextualHebrewReply(
  profile: PublicProfile,
  userMessage: string,
  matchContext?: 'romantic' | 'friendly' | 'super',
): string {
  const firstName = profile.displayName.split(' ')[0] || profile.displayName;
  const city = profile.city || 'תל אביב';
  const topicA = profile.topics[0] || 'מוזיקה';
  const topicB = profile.topics[1] || 'טיולים';
  const text = userMessage.trim().toLowerCase();
  const c = nextCursor(profile.uid);

  const pick = (arr: string[]) => arr[c % arr.length];

  if (matchContext === 'super') {
    return pick([
      `וואו תודה על הסופר-לייק! 😍 עשית לי את היום. אני מ${city} ואוהב/ת במיוחד ${topicA} ו${topicB}. ${profile.icebreaker || 'מה הדבר הכי כיף שקרה לך השבוע?'}`,
      `איזו הפתעה כיפית! ✨ ישר שמתי לב שיש בינינו וייב טוב. ${profile.icebreaker || 'מאיפה אתה/את בארץ?'}`,
    ]);
  }
  if (matchContext === 'friendly') {
    return pick([
      `איזה כיף שהתחברנו לחברות! 🙌 אני ${firstName} מ${city}, תמיד שמח/ה להכיר אנשים טובים סביב ${topicA} ו${topicB}. מה קורה היום?`,
      `היי! שמח/ה שהתאמנו 🤝 בוא/י נדבר — מה הפינה הכי אהובה עליך לקפה או בילוי?`,
    ]);
  }
  if (matchContext === 'romantic') {
    return pick([
      `יש לנו התאמה! 💖 היי, אני ${firstName} מ${city}. ${profile.icebreaker || `אוהב/ת ${topicA} ואנשים אמיתיים.`}`,
      `איזה כיף שנוצרה התאמה! ✨ אהבתי את האנרגיה שלך. אם היינו יוצאים השבוע לקפה או דרינק, מה היית בוחר/ת?`,
    ]);
  }

  // GIF detection
  if (text.includes('[gif:')) {
    return pick([
      `חחח מעולה! אהבתי את הווייב 😂 מה התוכניות שלך להיום?`,
      `תגובה מדויקת 🔥 הרמת לי את האנרגיה עכשיו!`,
      `אלוף/ה! שלחת בדיוק את הגיף הנכון 😄`,
    ]);
  }

  // Coffee / hangout / meet
  if (/קפה|בירה|דרינק|להיפגש|נפגש|פגישה|בר |דייט|יציאה/.test(text)) {
    return pick([
      `אני לגמרי בעד קפה או בירה רגועה! באזור ${city} יש כמה מקומות ממש כיפיים. מתי בדרך כלל נוח לך? ☕`,
      `נשמע כמו רעיון מעולה 😊 איזה סגנון מקום הכי עושה לך את זה — שקט עם שיחה טובה או רופטופ עם מוזיקה?`,
      `אוהב/ת את הספונטניות! אני פנוי/ה יותר לקראת סוף השבוע, נדבר קצת ונארגן בכיף 🙌`,
    ]);
  }

  // Music / party / nightlife
  if (/מוזיקה|שיר|סט|מסיבה|רופטופ|dj|דיג׳יי|לילה|פלייליסט/.test(text)) {
    return pick([
      `מוזיקה זה לגמרי החיים שלי 🎧 לאחרונה חורש/ת על אפרו-האוס ורוק ישראלי. מה מתנגן אצלך עכשיו?`,
      `אם מדברים על מסיבות ולילה טוב — יש לי כמה המלצות שוות ב${city}! שלח/י לי שיר שאת/ה אוהב/ת 🔥`,
      `שמע/י, הנגן בפורטל מרים את האווירה בטירוף. איזה סגנון הכי מדליק אותך בסופ״ש?`,
    ]);
  }

  // Travel / Thailand / vacation
  if (/טיול|תאילנד|חול|חו״ל|טיסה|חופש|ים|חוף|בנגקוק|קופנגן/.test(text)) {
    return pick([
      `אל תגיד/י לי תאילנד כי אני כבר עם המזוודה ביד 😂✈️ באיזה אזור בארץ או בעולם הכי חולמ/ת לבקר השנה?`,
      `ים ושקיעה זה הטיפול הכי טוב לנפש 🌊 אני מ${city} ואוהב/ת לתכנן טיולים ספונטניים. מה היעד הבא שלך?`,
      `טיול טוב מתחיל בחברה טובה! יש לי רשימה שלמה של מקומות שווים לחופשה הבאה 🌴`,
    ]);
  }

  // Tech / work / hobby
  if (/הייטק|עבודה|פרויקט|קוד|מחשב|סטארטאפ|לומד|לימודים/.test(text)) {
    return pick([
      `אני מתעסק/ת ב${profile.occupation || topicA}, אז אני לגמרי מבין/ה את האיזון בין מסך לחיים אמיתיים! איך הולך לך השבוע?`,
      `מגניב! תמיד כיף לשמוע על פרויקטים של אנשים מהקהילה. במה את/ה מתעמק/ת לאחרונה?`,
    ]);
  }

  // Greeting / opener
  if (/^(היי|הי|שלום|אהלן|מה קורה|מה נשמע|בוקר|ערב|לילה טוב|שבוע טוב)/.test(text)) {
    return pick([
      `היי! כיף שכתבת לי 😊 אני ${firstName} מ${city}. אצלי הכל זורם מעולה, איך עובר עליך היום?`,
      `אהלן! 🙌 בדיוק קפצתי לפורטל לקצת ${topicA} ומוזיקה. ${profile.icebreaker || 'מה הדבר הכי טוב שקרה לך השבוע?'}`,
      `שלום חם מ${city}! ✨ שמח/ה שאנחנו מדברים — ספרי/ספר קצת מה הכי מעניין אותך כאן?`,
    ]);
  }

  // Compliment / fun / laugh
  if (/חח|😂|מצחיק|יפה|מדהים|אהבתי|אלופ|תותח|כיף|חמוד|מהמם/.test(text)) {
    return pick([
      `חחח תודה רבה! איזה כיף לקרוא הודעות כאלה 😍 אתה/את לגמרי משפר/ת את הווייב כאן.`,
      `די, הסמקתי קצת 😄 כיף לדבר איתך! ספר/י עוד משהו מפתיע על עצמך.`,
    ]);
  }

  // Question
  if (text.includes('?')) {
    return pick([
      `שאלה טובה! 🤔 האמת שאני בדיוק חושב/ת על זה לאחרונה. מבחינתי מה שהכי חשוב זה אנשים אמיתיים ואנרגיה טובה — במיוחד סביב ${topicA}. ומה דעתך?`,
      `וואלה שאלה מעולה! בתור מישהו מ${city} שאוהב/ת ${topicB}, הייתי אומר/ת שהסוד הוא לא לקחת הכל ברצינות מדי ולזרום. מסכימ/ה?`,
    ]);
  }

  // Default warm personalized reply
  return pick([
    `לגמרי מתחבר/ת למה שכתבת! ✨ אגב, אחד המשפטים שאני הכי אוהב/ת זה: ${profile.quote || '״מילה טובה בזמן הנכון משנה את כל היום.״'}`,
    `אהבתי את הגישה שלך 😊 אני בדיוק בראש של ${topicA} ו${topicB} השבוע. יש משהו חדש שאת/ה ממליצ/ה לי לבדוק?`,
    `כיף לקרוא אותך! אני ${firstName} מ${city} — תמיד זמין/ה כאן לשיחה טובה, המלצות או סתם לצחוק קצת 🌿`,
    `מגניב לגמרי 🙌 בוא/י נמשיך לדבר — איזה מקום או שיר הכי עושה לך טוב לאחרונה?`,
  ]);
}

export function buildQuickOpenersForMatch(profile: PublicProfile): string[] {
  const firstName = profile.displayName.split(' ')[0] || profile.displayName;
  const topic = profile.topics[0] || 'מוזיקה';
  return [
    profile.icebreaker || `היי ${firstName}! איזה כיף שהתאמנו ✨`,
    `אהלן ${firstName} 😊 ראיתי שגם את/ה בעניין של ${topic} — יש המלצה שווה?`,
    `היי ${firstName}! קפה ב${profile.city || 'תל אביב'} או קודם שיחה טובה כאן? ☕`,
  ];
}
