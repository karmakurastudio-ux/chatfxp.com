/**
 * Live Cloudflare Persona Engine client (`POST /api/ai/persona-reply`) with seamless,
 * invisible fallback for both `#חדרים` and `אישי` chat threads.
 *
 * - Sends `{ userId, personaName, personaTrait, message }` where `personaTrait` combines
 *   the persona's short trait with a concise summary of the last 2–3 messages in that thread.
 * - Handles `mode: "live_ai"` and `mode: "prefab_fallback"` (`user_cooldown`, `daily_ceiling`,
 *   `rate_limit`) completely invisibly — never exposing cooldowns, timers, or technical labels.
 * - Enforces strict per-room deduplication and prevents consecutive duplicate messages from
 *   the same sender.
 */

export interface ThreadChatTurn {
  role: 'user' | 'assistant';
  senderId: string;
  senderName: string;
  text: string;
}

export interface CoherentChatReplyParams {
  threadId: string;
  userId?: string | null;
  chamberId?: string;
  personaId: string;
  personaName: string;
  personaBio: string;
  personaGender?: 'f' | 'm';
  personaCity?: string;
  personaOccupation?: string;
  personaRole?: 'warm' | 'music' | 'sharp' | 'playful' | 'dm';
  recentMessages: ThreadChatTurn[];
  userMessage: string;
  matchContext?: 'romantic' | 'friendly' | 'super';
}

export interface CoherentChatReplyResult {
  text: string;
  fromServer: boolean;
  mode: 'live_ai' | 'prefab_fallback';
  quotaFallback?: boolean;
}

const PERSONA_REPLY_ENDPOINT = '/api/ai/persona-reply';
const PERSONA_TIMEOUT_MS = 5000;
const ENDPOINT_MISSING_BACKOFF_MS = 45 * 1000;
const ANON_USER_ID_KEY = 'chatfxp-persona-uid-v1';

let endpointMissingUntil = 0;

// In-memory per-room history of already-sent assistant replies so phrases never repeat
const threadUsedReplies = new Map<string, string[]>();

export function getRealisticTypingDelayMs(): number {
  // Natural 1.5s–2.5s typing pacing
  return 1500 + Math.floor(Math.random() * 1000);
}

export function resolveStablePersonaUserId(explicitUserId?: string | null): string {
  const clean = (explicitUserId || '').trim();
  if (clean) return clean;
  if (typeof window === 'undefined') return 'guest-visitor';
  try {
    const existing = window.localStorage.getItem(ANON_USER_ID_KEY);
    if (existing) return existing;
    const fresh = `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(ANON_USER_ID_KEY, fresh);
    return fresh;
  } catch {
    return 'guest-visitor';
  }
}

export function normalizeReplyKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isDuplicateConsecutiveMessage(
  lastMessage: { senderId: string; text: string } | undefined | null,
  nextSenderId: string,
  nextText: string,
): boolean {
  if (!lastMessage) return false;
  if (lastMessage.senderId !== nextSenderId) return false;
  const a = normalizeReplyKey(lastMessage.text);
  const b = normalizeReplyKey(nextText);
  return Boolean(a && b && a === b);
}

export function buildPersonaTraitWithContext(
  personaBio: string,
  recentMessages: readonly ThreadChatTurn[],
  currentUserMessage: string,
): string {
  const cleanTrait = personaBio.replace(/\s+/g, ' ').trim().slice(0, 120);
  const currentNorm = normalizeReplyKey(currentUserMessage);

  // Exclude the very last item if it is already the current user message being sent
  const prior = recentMessages.filter((m, idx) => {
    if (idx === recentMessages.length - 1 && m.role === 'user') {
      return normalizeReplyKey(m.text) !== currentNorm;
    }
    return true;
  });

  const lastFew = prior
    .slice(-3)
    .map((m) => {
      const snippet = stripQuotePrefix(m.text).replace(/\s+/g, ' ').trim().slice(0, 72);
      if (!snippet) return '';
      const speaker = m.role === 'user' ? 'משתמש' : m.senderName.split(/\s+/)[0] || 'חבר';
      return `${speaker}: ${snippet}`;
    })
    .filter(Boolean);

  if (lastFew.length === 0) return cleanTrait || 'שיחה חברית, טבעית וקצרה בעברית';
  const summary = `הקשר אחרון: ${lastFew.join(' | ')}`;
  return cleanTrait ? `${cleanTrait} | ${summary}` : summary;
}

export function stripQuotePrefix(text: string): string {
  const lines = text.split('\n');
  if (lines.length > 1 && lines[0].trim().startsWith('> ↩')) {
    return lines.slice(1).join(' ').trim();
  }
  return text.trim();
}

function getUsedReplyKeys(threadId: string, recentMessages: readonly ThreadChatTurn[]): string[] {
  const keys = new Set<string>();
  const recorded = threadUsedReplies.get(threadId) || [];
  for (const r of recorded) keys.add(r);
  for (const m of recentMessages) {
    if (m.role === 'assistant' && m.text) {
      keys.add(normalizeReplyKey(m.text));
    }
  }
  return Array.from(keys);
}

export function hasBeenSaidInThread(
  candidate: string,
  threadId: string,
  recentMessages: readonly ThreadChatTurn[],
): boolean {
  const norm = normalizeReplyKey(candidate);
  if (!norm) return true;
  const used = getUsedReplyKeys(threadId, recentMessages);
  const head = norm.slice(0, 26);
  for (const prev of used) {
    if (!prev) continue;
    if (prev === norm) return true;
    if (head.length >= 16 && prev.startsWith(head)) return true;
  }
  return false;
}

function rememberThreadReply(threadId: string, text: string): void {
  const key = normalizeReplyKey(text);
  if (!key) return;
  const prev = threadUsedReplies.get(threadId) || [];
  if (prev.includes(key)) return;
  threadUsedReplies.set(threadId, [...prev, key].slice(-30));
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickFresh(
  candidates: readonly string[],
  threadId: string,
  recentMessages: readonly ThreadChatTurn[],
  seedStr: string,
): string | null {
  if (candidates.length === 0) return null;
  const start = hashSeed(seedStr) % candidates.length;
  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[(start + i) % candidates.length];
    if (!hasBeenSaidInThread(candidate, threadId, recentMessages)) {
      return candidate;
    }
  }
  return null;
}

function inferGender(gender?: 'f' | 'm', name?: string): 'f' | 'm' {
  if (gender === 'f' || gender === 'm') return gender;
  const first = (name || '').trim().split(/\s+/)[0] || '';
  const femaleHints = [
    'ליאת',
    'נועה',
    'מאיה',
    'שירה',
    'תמר',
    'יעל',
    'מיכל',
    'עדי',
    'רוני',
    'דנה',
    'אורלי',
    'הילה',
    'שני',
    'מור',
    'ענבל',
    'איילת',
    'גלי',
    'לירון',
    'ספיר',
    'ניצן',
    'אלה',
    'נעמה',
    'טל',
    'רותם',
  ];
  if (femaleHints.includes(first) || first.endsWith('ה') || first.endsWith('ית')) {
    return 'f';
  }
  return 'm';
}

function isShortAffirmative(clean: string): boolean {
  if (clean.length > 28) return false;
  return /^(כן|כן בטח|בטח|בטח שכן|סבבה|סבבה לגמרי|לגמרי|יאללה|יאלה|ברור|אחלה|מעולה|מגניב|אוקיי|אוקי|אוקיי סבבה|טוב|בכיף|וואלה|מדויק|נכון|בול|הכי|אש|יואו|סגור|מתאים|זורם|זורמת|ok|yes|yep|sure|👍|👌|💯|🔥|❤️)+[\s!.,?]*$/i.test(
    clean,
  );
}

function isShortNegative(clean: string): boolean {
  if (clean.length > 26) return false;
  return /^(לא|לא ממש|פחות|לא עכשיו|לא בטוח|לא בטוחה|עזוב|עזבי|ותר|ותרי|פחות בא לי|לא כזה|ממש לא|no|nope)+[\s!.,?]*$/i.test(
    clean,
  );
}

function isShortUnsure(clean: string): boolean {
  if (clean.length > 26) return false;
  return /^(אולי|נראה|לא יודע|לא יודעת|מתלבט|מתלבטת|תלוי|נחשוב|אולי בהמשך|אולי אחר כך)+[\s!.,?]*$/i.test(
    clean,
  );
}

function isShortThanks(clean: string): boolean {
  if (clean.length > 24) return false;
  return /^(תודה|תודה רבה|תודה!|תנקס|מעריך|מעריכה|אלוף|אלופה|מלך|מלכה|איזה חמוד|איזו חמודה)+[\s!.,?]*$/i.test(
    clean,
  );
}

function isShortLaugh(clean: string): boolean {
  if (clean.length > 18) return false;
  return /^(ח{2,}|ה{2,}|😂|😄|😅|🤣|😆|חחח+[\s!😂😄😅🤣]*)+$/i.test(clean);
}

function buildShortFollowUp(params: {
  cleanUser: string;
  lastAssistant: string;
  gender: 'f' | 'm';
  city: string;
  threadId: string;
  recentMessages: readonly ThreadChatTurn[];
  seedStr: string;
}): string | null {
  const { cleanUser, lastAssistant, gender, city, threadId, recentMessages, seedStr } = params;
  const g = (f: string, m: string) => (gender === 'f' ? f : m);
  const prev = lastAssistant.toLowerCase();

  if (isShortNegative(cleanUser)) {
    return pickFresh(
      [
        'סבבה לגמרי, בלי לחץ. על מה יותר בא לך לדבר עכשיו?',
        `הכי ${g('מבינה', 'מבין')}, אז נעזוב את זה. איך עובר עליך הערב בינתיים?`,
        'לגמרי בסדר! אז נחליף כיוון — מה הדבר הכי מעניין שעשית השבוע?',
        'מובן לגמרי. סתם בשביל הכיף, איפה היית מעדיף להיות עכשיו?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:neg`,
    );
  }

  if (isShortUnsure(cleanUser)) {
    return pickFresh(
      [
        'בלי לחץ בכלל, אפשר פשוט לזרום. מה הכי מסקרן אותך כרגע?',
        `לגמרי ${g('מבינה', 'מבין')} את ההתלבטות. רוצה שנזרוק רגע שתי אופציות ונראה מה מדבר אליך?`,
        'אין מה למהר. ספר לי מה המצב רוח שלך היום ונזרום משם.',
      ],
      threadId,
      recentMessages,
      `${seedStr}:unsure`,
    );
  }

  if (isShortThanks(cleanUser)) {
    return pickFresh(
      [
        'בכיף גדול! מה התוכניות להמשך היום?',
        'באהבה, מתי שבא לך. איך מתקדם היום בינתיים?',
        `בשמחה! אם בא לך להמשיך לפטפט אני ${g('כאן', 'כאן')}.`,
      ],
      threadId,
      recentMessages,
      `${seedStr}:thanks`,
    );
  }

  if (isShortLaugh(cleanUser)) {
    return pickFresh(
      [
        'חחח טוב שלפחות האווירה קלילה! מה עושים הערב?',
        'איזה כיף להוציא ממך חיוך. יש לך עוד סיפור מצחיק מהשבוע?',
        `חחח ${g('אוהבת', 'אוהב')} את הווייב שלך. איך עובר עליך היום עד עכשיו?`,
      ],
      threadId,
      recentMessages,
      `${seedStr}:laugh`,
    );
  }

  if (isShortAffirmative(cleanUser)) {
    // Follow up directly on what the persona JUST asked or suggested in lastAssistant!
    if (/מוזיקה|פסקול|פלייליסט|מיקס|שיר|סט|קצב|אמן|רוק|האוס|טכנו|לשמוע/.test(prev)) {
      return pickFresh(
        [
          'מעולה! אז יותר בא לך משהו רגוע ברקע או קצב שמרים את האנרגיה?',
          'יאללה, זרוק לי שם של אמן או שיר שאתה אוהב ואקלע בדיוק לכיוון שלך.',
          'אחלה, יש לי כמה המלצות שוות — יותר ישראלי או לועזי?',
          'סגור! מה השיר האחרון שממש נתקע לך בראש?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-music`,
      );
    }

    if (/קפה|בירה|דרינק|להיפגש|נפגש|דייט|יציאה|בר |רופטופ|פינה|בילוי/.test(prev)) {
      return pickFresh(
        [
          'איזה כיף! מתי בדרך כלל יותר נוח לך — ערב רגוע באמצע השבוע או בסופ״ש?',
          `מעולה! ${g('אני יותר טיפוס', 'אני יותר טיפוס')} של קפה שכונתי שקט או מקום עם קצת מוזיקה — מה יותר מדבר אליך?`,
          `סגור, יש כמה פינות ממש נעימות באזור ${city}. מאיזה אזור נוח לך בדרך כלל?`,
          'אחלה, אז מה ההזמנה הקבועה שלך — הפוך חזק או בירה קרה?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-meet`,
      );
    }

    if (/פרויקט|רעיון|צעד|עבודה|סטאק|קוד|הייטק|יעד|עסק|לבנות/.test(prev)) {
      return pickFresh(
        [
          'יאללה בוא נצלול — מה החלק שהכי תקוע כרגע?',
          'אחלה, תן לי משפט אחד על מה מדובר ונראה מה הכי חכם לעשות ראשון.',
          'מעולה! מה התוצאה שהכי תשמח אותך לסגור בזה השבוע?',
          'סגור, אני בעניין. מאיפה הכי בא לך להתחיל?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-work`,
      );
    }

    if (/טיול|חופש|חו״ל|יעד|ים|חוף|סופ״ש|שקיעה|חופשה/.test(prev)) {
      return pickFresh(
        [
          'איזה כיף! יש לך כבר יעד ספציפי בראש או שעדיין פתוח להצעות?',
          'לגמרי עושה חשק. יותר ים ושקט או לטייל ולהסתובב כל היום?',
          'מעולה, מתי הפעם האחרונה שיצא לך באמת להתנתק לכמה ימים?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-travel`,
      );
    }

    if (/הודעת פתיחה|פרופיל|שיחה ראשונה|דייטים|היכרויות/.test(prev)) {
      return pickFresh(
        [
          'אחלה! ספר לי פרט אחד קטן מהפרופיל שלהם ונבנה יחד פתיחה טבעית שלא נשמעת כמו קלישאה.',
          'מעולה, יש מישהו ספציפי שחשבת לשלוח לו הודעה היום?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-dating`,
      );
    }

    if (/אוכל|מסעדה|סרט|סדרה|הופעה|רכילות|טרנד|חדשות|פרשה/.test(prev)) {
      return pickFresh(
        [
          'יאללה תן לי המלצה אחת טובה שאסור לפספס!',
          'אחלה, מה הדבר האחרון שתפס אותך חזק השבוע?',
          'מעולה — סקרנת אותי, ספר לי מה הכי בלט שם לדעתך.',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-culture`,
      );
    }

    if (/איך עובר|איך מרגיש|לספר|מה קורה|מה הדבר|רגוע או עמוס|לשתף/.test(prev)) {
      return pickFresh(
        [
          'יאללה אני פה, שפוך — מה הדבר שהכי מעסיק אותך היום?',
          'בכיף, תתחיל מאיפה שנוח לך — מה קרה היום?',
          'מעולה! יש איזה רגע טוב מהיום שבא לך לשתף?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:aff-share`,
      );
    }

    // Generic concrete follow-up to an affirmative answer (never "שומעת אותך לגמרי...")
    return pickFresh(
      [
        `סגור, ${g('אהבתי', 'אהבתי')}! תן לי עוד פרט אחד קטן כדי שאדע לאיזה כיוון לזרום.`,
        `יאללה ${g('זורמת', 'זורם')} איתך — מאיפה בא לך להתחיל?`,
        'מעולה! מה הכי מדבר אליך בזה כרגע?',
        'אחלה, אז מה השלב הבא מבחינתך?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:aff-general`,
    );
  }

  return null;
}

/**
 * Generates a natural, 1–2 sentence casual Hebrew reply grounded in the exact thread history.
 * Never stuffs raw tag lists and never repeats an already-used phrase in the same thread.
 */
export function generateCoherentLocalReply(params: CoherentChatReplyParams): string {
  const {
    threadId,
    personaName,
    personaBio,
    personaGender,
    personaCity,
    personaOccupation,
    personaRole = 'dm',
    recentMessages,
    userMessage,
    matchContext,
  } = params;

  const firstName = personaName.trim().split(/\s+/)[0] || personaName;
  const city = personaCity || 'תל אביב';
  const gender = inferGender(personaGender, firstName);
  const g = (f: string, m: string) => (gender === 'f' ? f : m);

  const cleanUser = stripQuotePrefix(userMessage);
  const lower = cleanUser.toLowerCase();

  const assistantTurns = recentMessages.filter((m) => m.role === 'assistant');
  const lastAssistant = assistantTurns[assistantTurns.length - 1]?.text || '';
  const turnIndex = assistantTurns.length;
  const seedStr = `${threadId}:${turnIndex}:${cleanUser}`;

  const finalize = (chosen: string): string => {
    rememberThreadReply(threadId, chosen);
    return chosen;
  };

  // 1. First-turn match openers (short & human, no tag-list dumps)
  if (turnIndex === 0 && matchContext) {
    if (matchContext === 'super') {
      const pick = pickFresh(
        [
          `וואו תודה על הסופר-לייק! עשית לי את היום — איך עובר עליך השבוע?`,
          `איזו הפתעה כיפית! ישר הרגשתי וייב טוב, מאיפה אתה בארץ?`,
        ],
        threadId,
        recentMessages,
        `${seedStr}:super`,
      );
      if (pick) return finalize(pick);
    }
    if (matchContext === 'friendly') {
      const pick = pickFresh(
        [
          `היי! כיף שהתחברנו, אני ${firstName} מ${city}. מה קורה היום?`,
          `איזה כיף שהתאמנו! מה הפינה הכי אהובה עליך לקפה או סתם לשבת?`,
        ],
        threadId,
        recentMessages,
        `${seedStr}:friendly`,
      );
      if (pick) return finalize(pick);
    }
    if (matchContext === 'romantic') {
      const pick = pickFresh(
        [
          `יש לנו התאמה! היי, אני ${firstName} מ${city}. אם היינו יוצאים השבוע, היית בוחר קפה או דרינק?`,
          `איזה כיף שהתאמנו! אהבתי את האנרגיה שלך — איך עובר עליך היום?`,
        ],
        threadId,
        recentMessages,
        `${seedStr}:romantic`,
      );
      if (pick) return finalize(pick);
    }
  }

  // 2. Short replies ("כן", "כן בטח", "סבבה", "לא", "אולי", "תודה", "חחח") -> follow up on lastAssistant!
  const shortFollowUp = buildShortFollowUp({
    cleanUser,
    lastAssistant,
    gender,
    city,
    threadId,
    recentMessages,
    seedStr,
  });
  if (shortFollowUp) return finalize(shortFollowUp);

  // 3. GIF reaction
  if (lower.includes('[gif:')) {
    const pick = pickFresh(
      [
        'חחח בול על הווייב! מה התוכניות שלך להיום?',
        'תגובה מדויקת, הרמת לי את המצב רוח עכשיו!',
        'חחח אהבתי, איך עובר עליך היום בינתיים?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:gif`,
    );
    if (pick) return finalize(pick);
  }

  // 4. Greeting (avoid re-introducing name/city after turn 0!)
  if (/^(היי|הי|שלום|אהלן|הלו|מה קורה|מה נשמע|בוקר טוב|ערב טוב|לילה טוב|שבוע טוב)\b/.test(lower)) {
    const greetings =
      turnIndex === 0
        ? [
            `היי! כיף שכתבת, אני ${firstName}. איך עובר עליך היום?`,
            `אהלן! מה קורה? איך מתקדם השבוע בינתיים?`,
            `היי, ${g('שמחה', 'שמח')} שכתבת! אצלי אחלה, מה איתך?`,
          ]
        : [
            'היי שוב! מה חדש מאז שדיברנו?',
            'אהלן! איך מתקדם היום שלך בינתיים?',
            'היי, כיף לראות אותך שוב כאן. מה קורה?',
          ];
    const pick = pickFresh(greetings, threadId, recentMessages, `${seedStr}:greet`);
    if (pick) return finalize(pick);
  }

  // 5. Tired / stressed / down
  if (/עייף|עייפה|מותש|מותשת|לחץ|לחוץ|לחוצה|עמוס|קשה לי|מבאס|באסה|עצוב|עצובה|לבד|לא ישן|לא ישנה|גמור|גמורה/.test(lower)) {
    const pick = pickFresh(
      [
        'מבאס לשמוע, ימים כאלה באמת שואבים כוח. מה הכי העמיס עליך היום?',
        `מכיר${gender === 'f' ? 'ה' : ''} את ההרגשה הזו מקרוב. הצלחת לפחות לקחת לעצמך הפסקה קטנה היום?`,
        'לפעמים הכי נכון פשוט להוריד הילוך ולא להילחם ביום כזה. מה בדרך כלל עוזר לך קצת להשתחרר?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:low`,
    );
    if (pick) return finalize(pick);
  }

  // 6. Happy / good news / proud
  if (/שמח|שמחה|הצלחתי|סגרתי|מתרגש|מתרגשת|חוגג|חוגגת|התקבלתי|חדשות טובות|איזה כיף|מדהים/.test(lower)) {
    const pick = pickFresh(
      [
        `וואו איזה כיף לשמוע! ${g('שמחה', 'שמח')} ממש בשבילך — ספר לי מה קרה!`,
        'איזו אנרגיה טובה! מגיע לך ממש, איך חוגגים את זה?',
        'חדשות מעולות! זה משהו שעבדת עליו הרבה זמן?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:high`,
    );
    if (pick) return finalize(pick);
  }

  // 7. Coffee / drink / hangout / meet
  if (/קפה|בירה|דרינק|להיפגש|נפגש|פגישה|בר |דייט|יציאה/.test(lower)) {
    const pick = pickFresh(
      [
        `אני לגמרי בעד! יותר מתאים לך קפה רגוע או דרינק בערב?`,
        `נשמע רעיון מעולה. באזור ${city} יש כמה מקומות ממש כיפיים — מתי בדרך כלל נוח לך?`,
        'אוהב את הספונטניות! מקום שקט לשיחה טובה או רופטופ עם מוזיקה?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:meet`,
    );
    if (pick) return finalize(pick);
  }

  // 8. Music / playlists / shows
  if (/מוזיקה|שיר|סט|מסיבה|רופטופ|dj|דיג׳יי|פלייליסט|הופעה|אמן/.test(lower)) {
    const pick = pickFresh(
      [
        'אחלה כיוון! מה השיר האחרון שלא יוצא לך מהראש?',
        'מוזיקה לגמרי משנה את כל האווירה. אתה יותר בקטע של משהו רגוע או מרים?',
        'שווה! היית בהופעה טובה לאחרונה או בעיקר פלייליסטים בבית?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:music`,
    );
    if (pick) return finalize(pick);
  }

  // 9. Travel / sea / vacation
  if (/טיול|תאילנד|חול|חו״ל|טיסה|חופש|חופשה|ים|חוף|שקיעה/.test(lower)) {
    const pick = pickFresh(
      [
        'עשית לי חשק לארוז עכשיו! לאן הכי בא לך לטוס או לנסוע?',
        'ים ושקיעה זה באמת הניקוי ראש הכי טוב שיש. מתי יצא לך להיות שם לאחרונה?',
        'נשמע חלום. יש לך כבר תאריכים בראש או שסתם מפנטזים בינתיים?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:travel`,
    );
    if (pick) return finalize(pick);
  }

  // 10. Work / tech / project / study
  if (/הייטק|עבודה|פרויקט|קוד|מחשב|סטארטאפ|לומד|לימודים|תואר|קריירה/.test(lower)) {
    const pick = pickFresh(
      [
        personaOccupation
          ? `בתור מי שמתעסק${gender === 'f' ? 'ת' : ''} ב${personaOccupation}, אני לגמרי ${g('מבינה', 'מבין')} את הקצב הזה. איך הולך שם השבוע?`
          : 'נשמע מעניין! אתה נהנה מזה כרגע או שבעיקר עמוס?',
        'מגניב לגמרי. מה החלק הכי מעניין שאתה עובד עליו עכשיו?',
        'כל הכבוד על ההשקעה! מצליח לשמור גם על זמן פנוי בערבים?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:work`,
    );
    if (pick) return finalize(pick);
  }

  // 11. Food / series / movies / fitness
  if (/אוכל|מסעדה|בישול|קפה|סרט|סדרה|נטפליקס|אימון|חדר כושר|ריצה|ספורט/.test(lower)) {
    const pick = pickFresh(
      [
        'אחלה בחירה! יש לך המלצה אחת חזקה שאסור לפספס?',
        'נשמע ממש טוב. כמה יוצא לך להגיע לזה בשגרה של השבוע?',
        'וואלה עשית לי חשק עכשיו! מה הפייבוריט שלך בזה?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:lifestyle`,
    );
    if (pick) return finalize(pick);
  }

  // 12. Direct questions from the user
  if (cleanUser.includes('?')) {
    if (/מאיפה|איפה את|איפה אתה|גר|גרה/.test(lower)) {
      const pick = pickFresh(
        [
          `אני מ${city}! ומאיפה אתה בארץ?`,
          `נמצא${gender === 'f' ? 'ת' : ''} באזור ${city}. איפה אתה מסתובב בדרך כלל?`,
        ],
        threadId,
        recentMessages,
        `${seedStr}:q-where`,
      );
      if (pick) return finalize(pick);
    }
    if (/מה עושה|עובד|עובדת|עיסוק|לומד|לומדת/.test(lower)) {
      const bioSnippet = personaOccupation || personaBio.split(/[.,·]/)[0]?.trim() || '';
      const pick = pickFresh(
        [
          bioSnippet
            ? `מתעסק${gender === 'f' ? 'ת' : ''} בעיקר ב${bioSnippet}. ומה הכיוון שלך ביום-יום?`
            : 'הרבה דברים במקביל, בעיקר דברים יצירתיים ושיחות טובות. ומה איתך?',
          'בגדול מנסה לשמור על איזון בין עבודה לחיים טובים. במה אתה עוסק?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:q-work`,
      );
      if (pick) return finalize(pick);
    }
    if (/מה נשמע|איך הולך|איך עובר|מה איתך|איך את|איך אתה/.test(lower)) {
      const pick = pickFresh(
        [
          'אצלי אחלה לגמרי, תודה ששאלת! איך עובר עליך היום?',
          'יום רגוע וטוב בינתיים. ואיך אצלך, עמוס או זורם?',
        ],
        threadId,
        recentMessages,
        `${seedStr}:q-how`,
      );
      if (pick) return finalize(pick);
    }
    const qPick = pickFresh(
      [
        `שאלה טובה! האמת שאני ${g('בעד', 'בעד')} פשוט ללכת עם מה שמרגיש טבעי. איך אתה רואה את זה?`,
        'וואלה תלוי במצב רוח, אבל בגדול עדיף לנסות מאשר סתם לחשוב על זה. מה הכיוון שלך?',
        `האמת שסקרנת אותי עם השאלה הזו — מה התשובה שלך עליה?`,
      ],
      threadId,
      recentMessages,
      `${seedStr}:q-gen`,
    );
    if (qPick) return finalize(qPick);
  }

  // 13. Short status word from user ("עמוס", "רגוע", "בסדר", "מעייף", "כיף")
  if (cleanUser.length <= 24 && /בסדר|רגיל|סביר|ככה ככה|רגוע|שקט|זורם|זורמת/.test(lower)) {
    const pick = pickFresh(
      [
        'רגוע זה לפעמים הכי טוב שיש. יש לך איזו תוכנית נחמדה להמשך הערב?',
        'כיף לשמוע שיציב ונעים. מה הכי בא לך לעשות כשמתפנה קצת זמן?',
        'לגמרי מובן. מה בדרך כלל הופך לך יום רגיל ליום ממש טוב?',
      ],
      threadId,
      recentMessages,
      `${seedStr}:status`,
    );
    if (pick) return finalize(pick);
  }

  // 14. Role-flavored reactive conversational replies (1–2 natural sentences, zero tag-stuffing)
  const rolePools: Record<NonNullable<CoherentChatReplyParams['personaRole']>, readonly string[]> = {
    music: [
      'אהבתי את הווייב! מה הפסקול שמתנגן לך בראש עכשיו?',
      'לגמרי יושב טוב על המוד של היום. בא לך להחליף המלצה לשיר טוב?',
      'וואלה, מעניין — זה לגמרי משנה את כל האווירה של הערב.',
      'נייס! מה הדבר הבא שבא לך לעשות היום?',
    ],
    sharp: [
      'נקודה חדה. אם היית בוחר צעד אחד קטן מזה להיום, מה הוא היה?',
      'אהבתי את איך שאתה חושב על זה. מה הכי חשוב לך שיצא מזה?',
      'תכל׳ס יש בזה המון היגיון. ניסית כבר להזיז את זה בפועל?',
      'מעניין לגמרי — מה החלק שהכי מסקרן אותך לבדוק שם?',
    ],
    playful: [
      'חחח אהבתי את הכיוון! תן לי עוד פרט קטן מהסיפור הזה.',
      'וואלה הפתעת אותי עכשיו, איך זה התגלגל לשם?',
      'נשמע כמו סיפור שצריך לספר על בירה או קפה. מה קרה אחר כך?',
      'חחח לגמרי! מה הדבר הכי מצחיק שקרה לך השבוע?',
    ],
    warm: [
      'כיף ששתפת בזה. איך זה מרגיש לך עכשיו כשאתה מסתכל על זה?',
      `לגמרי ${g('מבינה', 'מבין')} את הראש שלך. מה הכי תפס אותך בזה?`,
      'יש בזה משהו ממש אמיתי. זה משהו שמעסיק אותך כבר תקופה?',
      'אהבתי את הכנות שלך. מה היה הופך לך את ההמשך היום ליותר נעים?',
    ],
    dm: [
      `וואלה, ${g('מתחברת', 'מתחבר')} למה שכתבת. איך הגעת לזה בכלל?`,
      'נשמע מעניין ממש! ספר לי קצת יותר, איך זה קרה?',
      `אהבתי את הגישה שלך. מה הכי עושה לך טוב בשגרה של השבוע?`,
      `איזה קטע, בדיוק ${g('חשבתי', 'חשבתי')} על משהו דומה השבוע. מה התוכניות שלך להמשך?`,
      'כיף לדבר איתך, השיחה זורמת ממש טבעי. מאיפה אתה בארץ בכלל?',
      'מגניב לגמרי! יש משהו חדש שאתה מחכה לו השבוע?',
    ],
  };

  const primary = pickFresh(
    rolePools[personaRole] || rolePools.dm,
    threadId,
    recentMessages,
    `${seedStr}:role`,
  );
  if (primary) return finalize(primary);

  // Final unseen conversational fallback (guarantees zero repetition even in long threads)
  const overflow = pickFresh(
    [
      'מעניין! איך זה המשיך משם?',
      'וואלה, לא ציפיתי לזה — מה הכי הפתיע אותך בזה?',
      'אחלה נקודה. ספר לי מה עוד קורה איתך השבוע.',
      'לגמרי מסקרן, תמשיך — אני מקשיב.',
      'כיף לשמוע! יש עוד משהו שיושב לך בראש היום?',
    ],
    threadId,
    recentMessages,
    `${seedStr}:overflow`,
  );
  return finalize(overflow || `מעניין מה שכתבת — ספר לי עוד קצת על זה.`);
}

/**
 * Calls `POST /api/ai/persona-reply` with:
 * `{ userId, personaName, personaTrait, message }`
 *
 * - `mode === "live_ai"`: uses `response.reply` (preventing consecutive duplicate from same sender).
 * - `mode === "prefab_fallback"` (`user_cooldown` / `daily_ceiling` / `rate_limit`): seamlessly
 *   displays `response.reply` if natural and unused in this room, otherwise picks an unused
 *   character-matched Hebrew micro-reply from the local pool.
 * - Never exposes cooldown timers, rate-limit warnings, or technical errors.
 */
export async function requestCoreOsChatReply(
  params: CoherentChatReplyParams,
): Promise<CoherentChatReplyResult> {
  const last8 = params.recentMessages.slice(-8);
  const lastMsg = last8[last8.length - 1];
  const userId = resolveStablePersonaUserId(params.userId);
  const cleanUserMessage = stripQuotePrefix(params.userMessage);
  const personaTrait = buildPersonaTraitWithContext(
    params.personaBio,
    last8,
    cleanUserMessage,
  );

  let detectedQuotaFallback = false;

  if (typeof window !== 'undefined' && Date.now() >= endpointMissingUntil) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), PERSONA_TIMEOUT_MS);
    try {
      const payload: Record<string, string> = {
        userId,
        personaId: params.personaId,
        personaName: params.personaName,
        personaTrait,
        message: cleanUserMessage,
      };
      if (params.chamberId && params.chamberId.trim()) {
        payload.chamberId = params.chamberId.trim();
      }

      const res = await fetch(PERSONA_REPLY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });
      window.clearTimeout(timer);

      const ct = res.headers.get('content-type') || '';
      if ((res.ok || res.status === 429) && ct.includes('application/json')) {
        const data = (await res.json()) as {
          mode?: unknown;
          reason?: unknown;
          fallbackReason?: unknown;
          quota_fallback?: unknown;
          reply?: unknown;
          text?: unknown;
          message?: unknown;
        };
        const rawMode = typeof data.mode === 'string' ? data.mode : '';
        const rawReason = typeof data.reason === 'string' ? data.reason : '';
        const rawFallbackReason =
          typeof data.fallbackReason === 'string' ? data.fallbackReason : '';
        const isQuotaFallback =
          rawMode === 'quota_fallback' ||
          rawReason === 'quota_fallback' ||
          rawFallbackReason === 'quota_fallback' ||
          data.quota_fallback === true ||
          res.status === 429;
        detectedQuotaFallback = isQuotaFallback;

        const mode: 'live_ai' | 'prefab_fallback' =
          rawMode === 'live_ai' ? 'live_ai' : 'prefab_fallback';
        const rawReply =
          typeof data.reply === 'string'
            ? data.reply
            : typeof data.text === 'string'
              ? data.text
              : typeof data.message === 'string'
                ? data.message
                : '';
        const cleanReply = rawReply.trim().slice(0, 500);

        if (cleanReply) {
          const isConsecutiveDup = isDuplicateConsecutiveMessage(
            lastMsg,
            params.personaId,
            cleanReply,
          );
          if (mode === 'live_ai' && !isConsecutiveDup) {
            rememberThreadReply(params.threadId, cleanReply);
            return { text: cleanReply, fromServer: true, mode: 'live_ai', quotaFallback: false };
          }
          if (
            mode === 'prefab_fallback' &&
            !isConsecutiveDup &&
            !hasBeenSaidInThread(cleanReply, params.threadId, last8)
          ) {
            rememberThreadReply(params.threadId, cleanReply);
            return {
              text: cleanReply,
              fromServer: true,
              mode: 'prefab_fallback',
              quotaFallback: isQuotaFallback,
            };
          }
        }
      } else if (res.status === 404 || !ct.includes('application/json')) {
        endpointMissingUntil = Date.now() + ENDPOINT_MISSING_BACKOFF_MS;
      }
    } catch {
      window.clearTimeout(timer);
      // Silent fallback on network error / timeout — never surface technical errors
    }
  }

  return {
    text: generateCoherentLocalReply({ ...params, recentMessages: last8 }),
    fromServer: false,
    mode: 'prefab_fallback',
    quotaFallback: detectedQuotaFallback,
  };
}

export const requestPersonaReply = requestCoreOsChatReply;
