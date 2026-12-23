import { GENERATED_ASSETS } from '../types/portal';
import type {
  DailyPasuk,
  HevrutaGroup,
  PrayerTimeAlert,
  ShidduchProfile,
  TraditionLevel,
  UserProfileTraditionSettings,
} from '../types/portalSuite';

const TRADITION_STORAGE_KEY = 'chatfxp-tradition-settings-v1';

export const DEFAULT_TRADITION_SETTINGS: UserProfileTraditionSettings = {
  traditionLevel: 'secular',
  prayerAlertsEnabled: true,
  shabbatQuietMode: false,
};

export function loadTraditionSettings(): UserProfileTraditionSettings {
  if (typeof window === 'undefined') return DEFAULT_TRADITION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(TRADITION_STORAGE_KEY);
    if (!raw) return DEFAULT_TRADITION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserProfileTraditionSettings>;
    const validLevel: TraditionLevel =
      parsed.traditionLevel === 'traditional' || parsed.traditionLevel === 'observant'
        ? parsed.traditionLevel
        : 'secular';
    return {
      traditionLevel: validLevel,
      prayerAlertsEnabled:
        typeof parsed.prayerAlertsEnabled === 'boolean' ? parsed.prayerAlertsEnabled : true,
      shabbatQuietMode: Boolean(parsed.shabbatQuietMode),
    };
  } catch {
    return DEFAULT_TRADITION_SETTINGS;
  }
}

export function saveTraditionSettings(next: UserProfileTraditionSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TRADITION_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

export const TRADITION_LEVEL_META: Record<
  TraditionLevel,
  { labelHe: string; shortHe: string; descHe: string }
> = {
  secular: {
    labelHe: 'חילוני / כללי',
    shortHe: 'כללי',
    descHe: 'חוויית chatfxp הקלאסית: קבוצות כלליות, היכרויות פתוחות, חדשות, הורוסקופ וללא התראות תפילה.',
  },
  traditional: {
    labelHe: 'מסורתי',
    shortHe: 'מסורתי',
    descHe: 'פיד חברתי פתוח בתוספת זמני הדלקת נרות, מועדי ישראל, פסוק יומי ותזכורות עדינות לפני שבת.',
  },
  observant: {
    labelHe: 'דתי / שומר מסורת',
    shortHe: 'דתי / מסורתי',
    descHe: 'חוויית קהילה מלאה: התראת זמני תפילה, חברותות ושיעורים, שידוכים ממוקדי ערכים, שאלה לרב ופסוק יומי.',
  },
};

// ── LIVE PRAYER ALERT & COUNTDOWN CALCULATOR ──
export function computeActivePrayerAlert(
  cityName: string,
  now: Date = new Date(),
): PrayerTimeAlert {
  const isJlm = cityName.includes('ירושלים');
  const nowIl = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jerusalem',
  });
  const [nh, nm, ns] = nowIl.split(':').map(Number);
  const nowSec = (nh || 0) * 3600 + (nm || 0) * 60 + (ns || 0);
  const isFriday = now.getDay() === 5;

  const schedule: {
    prayerId: PrayerTimeAlert['prayerId'];
    labelHe: string;
    timeHHMM: string;
    windowBeforeMin: number;
    windowAfterMin: number;
    snippetTitleHe: string;
    snippetTextHe: string;
    psalmChapter: number;
  }[] = [
    {
      prayerId: 'shacharit',
      labelHe: 'שחרית',
      timeHHMM: '06:36',
      windowBeforeMin: 15,
      windowAfterMin: 140,
      snippetTitleHe: 'קריאת שמע וברכות השחר',
      snippetTextHe:
        'מוֹדֶה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה, רַבָּה אֱמוּנָתֶךָ. שְׁמַע יִשְׂרָאֵל ה׳ אֱלֹהֵינוּ ה׳ אֶחָד.',
      psalmChapter: 100,
    },
    {
      prayerId: 'mincha',
      labelHe: 'מנחה',
      timeHHMM: '12:15',
      windowBeforeMin: 15,
      windowAfterMin: 260,
      snippetTitleHe: 'אשרי יושבי ביתך — תפילת מנחה',
      snippetTextHe:
        'אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ עוֹד יְהַלְלוּךָ סֶּלָה. פּוֹתֵחַ אֶת יָדֶךָ וּמַשְׂבִּיעַ לְכָל חַי רָצוֹן. קָרוֹב ה׳ לְכָל קֹרְאָיו.',
      psalmChapter: 23,
    },
    ...(isFriday
      ? [
          {
            prayerId: 'shabbat_candles' as const,
            labelHe: 'הדלקת נרות שבת',
            timeHHMM: isJlm ? '16:14' : '16:33',
            windowBeforeMin: 35,
            windowAfterMin: 20,
            snippetTitleHe: 'ברכת הדלקת נרות שבת קודש',
            snippetTextHe:
              'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל שַׁבָּת. שבת שלום ומבורך!',
            psalmChapter: 92,
          },
        ]
      : []),
    {
      prayerId: 'maariv',
      labelHe: 'ערבית',
      timeHHMM: '17:12',
      windowBeforeMin: 15,
      windowAfterMin: 180,
      snippetTitleHe: 'תפילת ערבית — והוא רחום',
      snippetTextHe:
        'וְהוּא רַחוּם יְכַפֵּר עָו‍ֹן וְלֹא יַשְׁחִית... הַשְׁכִּיבֵנוּ ה׳ אֱלֹהֵינוּ לְשָׁלוֹם וְהַעֲמִידֵנוּ מַלְכֵּנוּ לְחַיִּים.',
      psalmChapter: 121,
    },
  ];

  // Check if currently inside an active prayer window
  for (const item of schedule) {
    const [h, m] = item.timeHHMM.split(':').map(Number);
    const targetSec = h * 3600 + m * 60;
    const minFromStart = (nowSec - targetSec) / 60;
    if (minFromStart >= -item.windowBeforeMin && minFromStart <= item.windowAfterMin) {
      const diff = Math.max(0, targetSec - nowSec);
      const hrs = Math.floor(diff / 3600);
      const mins = Math.floor((diff % 3600) / 60);
      return {
        prayerId: item.prayerId,
        labelHe: item.labelHe,
        timeHHMM: item.timeHHMM,
        countdownHe: diff === 0 ? 'הגיע הזמן' : `${hrs > 0 ? `${hrs}:` : ''}${String(mins).padStart(2, '0')} דק׳`,
        isWindowActive: true,
        snippetTitleHe: item.snippetTitleHe,
        snippetTextHe: item.snippetTextHe,
        psalmChapter: item.psalmChapter,
      };
    }
  }

  // Otherwise pick the next upcoming prayer
  for (const item of schedule) {
    const [h, m] = item.timeHHMM.split(':').map(Number);
    const targetSec = h * 3600 + m * 60;
    if (targetSec > nowSec) {
      const diff = targetSec - nowSec;
      const hrs = Math.floor(diff / 3600);
      const mins = Math.floor((diff % 3600) / 60);
      return {
        prayerId: item.prayerId,
        labelHe: item.labelHe,
        timeHHMM: item.timeHHMM,
        countdownHe: `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
        isWindowActive: false,
        snippetTitleHe: item.snippetTitleHe,
        snippetTextHe: item.snippetTextHe,
        psalmChapter: item.psalmChapter,
      };
    }
  }

  // Wrap around to tomorrow's Shacharit
  const first = schedule[0];
  const [fh, fm] = first.timeHHMM.split(':').map(Number);
  const diff = 86400 - nowSec + fh * 3600 + fm * 60;
  const hrs = Math.floor(diff / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  return {
    prayerId: first.prayerId,
    labelHe: first.labelHe,
    timeHHMM: first.timeHHMM,
    countdownHe: `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
    isWindowActive: false,
    snippetTitleHe: first.snippetTitleHe,
    snippetTextHe: first.snippetTextHe,
    psalmChapter: first.psalmChapter,
  };
}

// ── DAILY PASUK (CLOUDFLARE KV CACHE STUB + VOCALIZED HEBREW FALLBACK) ──
const FALLBACK_PASUK_LIST: Omit<DailyPasuk, 'dateIso' | 'source'>[] = [
  {
    id: 'pasuk-1',
    verseNikudHe: '״בְּכָל דְּרָכֶיךָ דָעֵהוּ, וְהוּא יְיַשֵּׁר אֹרְחֹתֶיךָ.״',
    citationHe: 'משלי ג׳, ו׳',
    reflectionHe:
      'גם בתוך שגרה עמוסה של עבודה, לימודים והחלטות יומיומיות — רגע קטן של כוונה ויושרה הופך כל פעולה פשוטה למשמעותית ומדויקת יותר.',
  },
  {
    id: 'pasuk-2',
    verseNikudHe: '״סוּר מֵרָע וַעֲשֵׂה טוֹב, בַּקֵּשׁ שָׁלוֹם וְרָדְפֵהוּ.״',
    citationHe: 'תהילים ל״ד, ט״ו',
    reflectionHe:
      'לא מספיק להימנע מפגיעה — השלום האמיתי נבנה כשאנחנו יוזמים מילה טובה, פיוס ומעשה קטן של חסד כלפי מי שסביבנו.',
  },
  {
    id: 'pasuk-3',
    verseNikudHe: '״אֵיזֶהוּ עָשִׁיר? הַשָּׂמֵחַ בְּחֶלְקוֹ.״',
    citationHe: 'פרקי אבות ד׳, א׳',
    reflectionHe:
      'עושר פנימי מתחיל בהכרת הטוב על מה שכבר נמצא בידינו היום — בריאות, משפחה, חברים ויכולת לצמוח.',
  },
  {
    id: 'pasuk-4',
    verseNikudHe: '״לֹא עָלֶיךָ הַמְּלָאכָה לִגְמֹר, וְלֹא אַתָּה בֶן חוֹרִין לִבָּטֵל מִמֶּנָּה.״',
    citationHe: 'פרקי אבות ב׳, ט״ז',
    reflectionHe:
      'אנחנו לא נדרשים לפתור את כל העולם ביום אחד, אלא לעשות את הצעד הנאמן והאפשרי שלנו כבר עכשיו.',
  },
];

export async function fetchDailyPasuk(): Promise<DailyPasuk> {
  const todayIso = new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch('/api/pasuk/daily', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = (await res.json()) as Partial<DailyPasuk>;
      if (data && data.verseNikudHe && data.citationHe) {
        return {
          id: data.id || `kv-${todayIso}`,
          verseNikudHe: data.verseNikudHe,
          citationHe: data.citationHe,
          reflectionHe: data.reflectionHe || '',
          dateIso: data.dateIso || todayIso,
          source: 'cloudflare_kv',
        };
      }
    }
  } catch {
    // Graceful local fallback
  }
  const dayIdx = Math.floor(Date.now() / 86400000) % FALLBACK_PASUK_LIST.length;
  return {
    ...FALLBACK_PASUK_LIST[dayIdx],
    dateIso: todayIso,
    source: 'local_fallback',
  };
}

// ── HEBREW WHISPER AUDIO TRANSCRIPTION STUB (READY FOR @cf/openai/whisper-large-v3-turbo) ──
export async function transcribeHebrewAudio(blob: Blob): Promise<{
  textHe: string;
  source: 'cloudflare_whisper' | 'fallback_demo';
}> {
  try {
    const form = new FormData();
    form.append('audio', blob, 'question.webm');
    form.append('language', 'he');
    const res = await fetch('/api/ai/whisper-he', {
      method: 'POST',
      body: form,
    });
    if (res.ok) {
      const json = (await res.json()) as { text?: string; textHe?: string };
      const textHe = (json.textHe || json.text || '').trim();
      if (textHe) {
        return { textHe, source: 'cloudflare_whisper' };
      }
    }
  } catch {
    // Graceful fallback when Workers AI endpoint isn't mounted yet
  }
  return {
    textHe: 'איך שומרים על שמחת חיים ואיזון רגשי בתקופה עמוסה לפי המקורות?',
    source: 'fallback_demo',
  };
}

// ── AI RABBI Q&A STUB (CLOUDFLARE WORKERS AI READY + WARM HEBREW FALLBACK) ──
export interface AiRabbiAnswer {
  answerHe: string;
  sourceRefHe: string;
  practicalStepHe: string;
  fromLiveAi: boolean;
}

export async function askAiRabbi(questionHe: string): Promise<AiRabbiAnswer> {
  const trimmed = questionHe.trim();
  try {
    const res = await fetch('/api/ai/rabbi-qa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionHe: trimmed }),
    });
    if (res.ok) {
      const json = (await res.json()) as Partial<AiRabbiAnswer>;
      if (json && json.answerHe) {
        return {
          answerHe: json.answerHe,
          sourceRefHe: json.sourceRefHe || 'מקורות היהדות וחז״ל',
          practicalStepHe: json.practicalStepHe || 'קחו רגע שקט של התבוננות היום.',
          fromLiveAi: true,
        };
      }
    }
  } catch {
    // Graceful offline / local fallback
  }

  if (/שבת|נרות|קידוש|הבדלה/.test(trimmed)) {
    return {
      answerHe:
        'שבת היא מתנת מנוחה לנפש ולמשפחה. כדאי להתחיל בהכנות מוקדמות ביום שישי כדי להיכנס לשבת בנחת, לכבות מסכים בהדרגה ולהדליק נרות בזמן מתוך שמחה.',
      sourceRefHe: 'שמות כ׳ · שולחן ערוך אורח חיים רס״ג',
      practicalStepHe: 'בחרו הרגל אחד נעים לשולחן השבת — דבר תורה קצר או שיתוף של דבר טוב מהשבוע.',
      fromLiveAi: false,
    };
  }
  if (/זוגיות|שידוך|אהבה|משפחה|הורים/.test(trimmed)) {
    return {
      answerHe:
        'במסורת היהודית "שלום בית" נבנה מוויתור הדדי, הקשבה נקייה והכרת הטוב על הפרטים הקטנים. במקום לחפש מי צודק, שאלו איך שני הצדדים יכולים להרגיש בטוחים ומכובדים יחד.',
      sourceRefHe: 'מסכת יבמות ס״ב · משלי ט״ו',
      practicalStepHe: 'אמרו היום מילה אחת של הערכה אמיתית לאדם קרוב בלי לחכות לאירוע מיוחד.',
      fromLiveAi: false,
    };
  }
  if (/פרנסה|עבודה|כסף|לחץ|חרדה|שמחה/.test(trimmed)) {
    return {
      answerHe:
        'חז״ל מלמדים שההשתדלות בידינו והתוצאה בברכה. כשמתמקדים בצעד המעשי של היום ומודים על היש, הלחץ מפנה מקום לשקט פנימי וליצירתיות.',
      sourceRefHe: 'תהילים ל״ז · חובות הלבבות (שער הביטחון)',
      practicalStepHe: 'פתחו את הבוקר ברשימת 3 דברים שאתם מודים עליהם וצעדו צעד אחד ממוקד.',
      fromLiveAi: false,
    };
  }
  return {
    answerHe:
      'שאלה יפה ועמוקה. במסורת ישראל מדגישים את השילוב בין חוכמת הלב למעשה הטוב: הקשיבו לשקט הפנימי, התייעצו עם אדם קרוב ובעל ניסיון, ופעלו מתוך כבוד ואחריות.',
    sourceRefHe: 'פרקי אבות א׳, ו׳ · משלי ג׳',
    practicalStepHe: 'הקדישו 5 דקות היום ללימוד פסוק אחד או שיחה כנה עם חברותא או רב/נית בקהילה.',
    fromLiveAi: false,
  };
}

// ── ZERO-COST DEEP HEBREW VOICE (window.speechSynthesis + OPTIONAL WEB AUDIO AMBIENT) ──
let ambientCtx: AudioContext | null = null;
let ambientGain: GainNode | null = null;

export function stopDeepHebrewVoice(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakDeepHebrewVoice(
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void },
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'he-IL';
  // Mysterious deep calm Hebrew voice profile
  utterance.pitch = 0.7;
  utterance.rate = 0.85;
  utterance.volume = 0.95;

  const voices = window.speechSynthesis.getVoices();
  const heVoice = voices.find((v) => v.lang.toLowerCase().startsWith('he'));
  if (heVoice) utterance.voice = heVoice;

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onEnd?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function setRabbiAmbientSound(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  if (!enabled) {
    if (ambientGain && ambientCtx) {
      ambientGain.gain.exponentialRampToValueAtTime(0.0001, ambientCtx.currentTime + 0.35);
      const ctxToClose = ambientCtx;
      window.setTimeout(() => {
        void ctxToClose.close().catch(() => {});
      }, 400);
    }
    ambientCtx = null;
    ambientGain = null;
    return;
  }
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const master = ctx.createGain();
    master.gain.value = 0.025;
    master.connect(ctx.destination);

    // Warm harmonic fifth drone (D2 + A2) for calm contemplative study ambiance
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = 146.83;
    osc2.frequency.value = 220.0;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(master);
    osc1.start();
    osc2.start();

    ambientCtx = ctx;
    ambientGain = master;
  } catch {
    // Ignore autoplay restriction errors
  }
}

// ── HEVRUTA & STUDY GROUPS (OBSERVANT MODE RE-MAPPING OF "קבוצות") ──
export const HEVRUTA_STUDY_GROUPS: readonly HevrutaGroup[] = [
  {
    id: 'hev-daf-yomi',
    titleHe: 'הדף היומי · חברותא ערב בזום ובבית המדרש',
    genderTrack: 'גברים בלבד',
    topicTag: 'גמרא',
    scheduleHe: 'כל ערב · 20:30–21:15',
    locationOrZoomHe: 'ירושלים / זום חי',
    membersCount: 142,
    descHe: 'לימוד קבוע וברור בדף היומי בקצב נעים עם דפי מקורות וסיכום יומי קצר.',
  },
  {
    id: 'hev-women-parasha',
    titleHe: 'שיעור נשים בפרשת השבוע ובית יהודי',
    genderTrack: 'נשים בלבד',
    topicTag: 'פרשת השבוע',
    scheduleHe: 'ימי שלישי · 20:00',
    locationOrZoomHe: 'תל אביב / זום לנשים',
    membersCount: 198,
    descHe: 'מפגש שבועי חם ומעמיק לנשים סביב פרשת השבוע, חסידות וחיזוק יומיומי.',
  },
  {
    id: 'hev-halacha-daily',
    titleHe: '2 הלכות ביום · הלכות שבת ויומיום (משנה ברורה וילקוט יוסף)',
    genderTrack: 'משפחות וקהילה',
    topicTag: 'הלכה',
    scheduleHe: 'כל בוקר · 07:45 (10 דק׳)',
    locationOrZoomHe: 'קבוצת קהילה + שמע קצר',
    membersCount: 316,
    descHe: 'הלכה למעשה בשפה בהירה לשלושת הנוסחים — אשכנז, ספרד ועדות המזרח.',
  },
  {
    id: 'hev-mussar-men',
    titleHe: 'חברותא מסילת ישרים ופרקי אבות לסטודנטים והייטקיסטים',
    genderTrack: 'גברים בלבד',
    topicTag: 'מוסר ומחשבה',
    scheduleHe: 'ימי חמישי · 21:00',
    locationOrZoomHe: 'פתח תקווה / גבעת שמואל / זום',
    membersCount: 89,
    descHe: 'חיבור בין עולם העבודה המודרני לעבודת המידות, שלווה פנימית ובניית אופי.',
  },
  {
    id: 'hev-women-tehillim',
    titleHe: 'מעגל נשים ללימוד מוסר, תהילים ותפילה',
    genderTrack: 'נשים בלבד',
    topicTag: 'מוסר ומחשבה',
    scheduleHe: 'מוצאי שבת · 21:00',
    locationOrZoomHe: 'חיפה, מודיעין וזום ארצי',
    membersCount: 164,
    descHe: 'שיח מעצים לנשים, חלוקת פרקי תהילים והשראה לפתיחת שבוע טוב.',
  },
];

// ── VALUES-ORIENTED SHIDDUCHIM PROFILES (OBSERVANT MODE DATING) ──
export const SHIDDUCH_PROFILES: readonly ShidduchProfile[] = [
  {
    id: 'shid-1',
    displayName: 'יעל מ.',
    age: 25,
    city: 'ירושלים',
    hashkafaHe: 'דתי לאומי',
    nusach: 'ספרד',
    familyValuesHe: 'שבת משפחתית, בית פתוח ומלא שמחה, שילוב תורה ועשייה מקצועית.',
    occupationHe: 'מרפאה בעיסוק וסטודנטית לתואר שני',
    seekingHe: 'בחור ערכי, רגיש, בעל מידות טובות עם חיוך וכיוון ברור לבניית בית נאמן.',
    shadchanNameHe: 'הרבנית שרה כהן (שדכנית קהילתית)',
    avatarUrl: GENERATED_ASSETS.avatarShlishYael,
  },
  {
    id: 'shid-2',
    displayName: 'יונתן ל.',
    age: 27,
    city: 'מודיעין-מכבים-רעות',
    hashkafaHe: 'תורני',
    nusach: 'אשכנז',
    familyValuesHe: 'קביעות עיתים לתורה, כבוד הדדי, חינוך באהבה ואהבת הארץ.',
    occupationHe: 'מהנדס תוכנה ובוגר ישיבת הסדר',
    seekingHe: 'בחורה חמה, חכמה ובעלת לב טוב שרוצה לבנות בית של תורה, חסד ושמחה.',
    shadchanNameHe: 'דוד לוי (חבר קרוב וממליץ)',
    avatarUrl: GENERATED_ASSETS.avatarShlishYonatan,
  },
  {
    id: 'shid-3',
    displayName: 'נועה א.',
    age: 24,
    city: 'פתח תקווה',
    hashkafaHe: 'מסורתי שומר שבת',
    nusach: 'עדות המזרח',
    familyValuesHe: 'כשרות, שבת חמה עם קידוש וארוחות משפחתיות, זוגיות של שותפות אמת.',
    occupationHe: 'מעצבת UX/UI',
    seekingHe: 'בחור רציני, מכבד, קליל ומשפחתי שמכוון לחתונה ולקשר יציב.',
    shadchanNameHe: 'מיכל א. (אחות גדולה / היכרות דרך משפחה)',
    avatarUrl: GENERATED_ASSETS.avatarNoa,
  },
  {
    id: 'shid-4',
    displayName: 'איתי ב.',
    age: 29,
    city: 'רעננה / תל אביב',
    hashkafaHe: 'חרדי מודרני',
    nusach: 'עדות המזרח',
    familyValuesHe: 'בית תורני-מודרני, ערכי צניעות וכבוד, עזרה לזולת ואווירה נינוחה.',
    occupationHe: 'רואה חשבון ומתנדב בקהילה',
    seekingHe: 'בחורה נעימה, יראת שמיים ובעלת הומור טוב להקמת בית שמח.',
    shadchanNameHe: 'אביחי (שדכן קהילת המרכז)',
    avatarUrl: GENERATED_ASSETS.avatarOmer,
  },
];
