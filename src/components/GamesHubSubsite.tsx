import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Check,
  CheckCircle2,
  Crown,
  ExternalLink,
  Flame,
  Gamepad2,
  Gift,
  Grid2x2,
  Lightbulb,
  ListChecks,
  Lock,
  Medal,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import type { BrokerAnimalFact } from '../server/googleDataBroker';
import {
  DAILY_MISSION_SPECS,
  buildLive50ProfileLeaderboard,
  bumpDailyMission,
  claimDailyMission,
  loadDailyMissions,
  type DailyMissionId,
  type DailyMissionsState,
} from '../utils/communityMissionsAndLeaderboard';
import { UserAvatar } from './PortalLogo';

interface GamesHubSubsiteProps {
  onAwardXp?: (amount: number, reasonHe: string) => void;
  liveTriviaQuestion?: {
    questionHe: string;
    optionsHe: string[];
    correctIndex: number;
    funFactHe: string;
  } | null;
  animalsDb?: BrokerAnimalFact[];
  currentUserName?: string;
  currentUserAvatar?: string;
  currentUserCity?: string;
  currentUserStreak?: number;
  currentUserKarma?: number;
}

type GameTabId = 'trivia' | 'reflex' | 'memory' | 'wordhe' | 'leaderboard';

interface TriviaItem {
  questionHe: string;
  optionsHe: string[];
  correctIndex: number;
  funFactHe: string;
  communityTip?: {
    labelHe: string;
    offerId: string;
  };
}

interface EarnedPerkOffer {
  id: string;
  offerId: string;
  badgeHe: string;
  titleHe: string;
  subtitleHe: string;
  ctaHe: string;
  emoji: string;
  minXp: number;
}

const EARNED_PERK_OFFERS: readonly EarnedPerkOffer[] = [
  {
    id: 'perk-flights',
    offerId: 'post-army-flights',
    badgeHe: 'הטבת מטיילים',
    titleHe: 'דילים שקטים לטיסות אחרי צבא והמזרח',
    subtitleHe: 'השוואת קונקשנים לתאילנד, וייטנאם ודרום אמריקה עם הטבת קהילה',
    ctaHe: 'צפה בהטבה',
    emoji: '✈️',
    minXp: 50,
  },
  {
    id: 'perk-iherb',
    offerId: 'iherb-wellness',
    badgeHe: 'בריאות וכושר',
    titleHe: 'הנחת חברים ב-iHerb על תוספים וקפה',
    subtitleHe: 'קופון קהילה פעיל למשלוחים מהירים לישראל',
    ctaHe: 'פתח קופון',
    emoji: '🌿',
    minXp: 50,
  },
  {
    id: 'perk-vpn',
    offerId: 'travel-vpn-shield',
    badgeHe: 'גלישה בטוחה',
    titleHe: 'מגן Wi-Fi ו-VPN לחופשות, עבודה וסטרימינג',
    subtitleHe: 'הנחה מיוחדת לשחקנים פעילים + חודש מתנה',
    ctaHe: 'ממש הטבה',
    emoji: '🛡️',
    minXp: 80,
  },
  {
    id: 'perk-coffee',
    offerId: 'coffee-gear-club',
    badgeHe: 'קפה וציוד',
    titleHe: 'פינוק קפה ספשלטי וציוד קמפינג',
    subtitleHe: 'שובר חבר לציוד טיולים, פולי קלייה טריים ומבצעי חמשוש',
    ctaHe: 'לכספת השובר',
    emoji: '☕',
    minXp: 110,
  },
];

const BUILTIN_TRIVIA: TriviaItem[] = [
  {
    questionHe: 'איזה אי בתאילנד מפורסם בעולם בזכות מסיבות הירח המלא (Full Moon)?',
    optionsHe: ['פוקט', 'קופנגן', 'קוסמוי', 'קו צ׳אנג'],
    correctIndex: 1,
    funFactHe: 'חוף האד-רין בקופנגן מארח בכל ירח מלא אלפי מטיילים מכל העולם וקהילה ישראלית חמה.',
    communityTip: {
      labelHe: 'מתכננים קפיצה לאיים? בדקו השוואת טיסות ומלונות לקופנגן',
      offerId: 'thailand-islands-deals',
    },
  },
  {
    questionHe: 'מהי שיטת החליטה היפנית שהפכה ללהיט בבתי הקפה של תל אביב וברלין?',
    optionsHe: ['פרנץ׳ פרס', 'V60 פור-אובר', 'מקינטה איטלקית', 'קפה טורקי'],
    correctIndex: 1,
    funFactHe: 'קוני ה-V60 של Hario מאפשרים שליטה מדויקת בקצב המזיגה וחושפים טעמים פירותיים נקיים בפולים.',
    communityTip: {
      labelHe: 'אוהבים קפה איכותי בבית? קבלו הטבת חברים לציוד ופולי קלייה',
      offerId: 'coffee-gear-club',
    },
  },
  {
    questionHe: 'באיזה חודש נערך לרוב פסטיבל המוזיקה הענק Tomorrowland בבלגיה?',
    optionsHe: ['מרץ', 'יולי', 'אוקטובר', 'דצמבר'],
    correctIndex: 1,
    funFactHe: 'הפסטיבל נפרש על שני סופי שבוע בחודש יולי ומארח מאות אלפי חובבי אלקטרוניקה ודיג׳יים מכל העולם.',
    communityTip: {
      labelHe: 'טסים לפסטיבלים בחו״ל? טיפים ל-eSIM וביטוח נסיעות משתלם',
      offerId: 'festival-travel-esim',
    },
  },
  {
    questionHe: 'מהו האגם המתוק הנמוך ביותר על פני כדור הארץ?',
    optionsHe: ['אגם קומו', 'הכנרת', 'ים המלח', 'אגם ויקטוריה'],
    correctIndex: 1,
    funFactHe: 'הכנרת נמצאת כ-210 מטרים מתחת לפני הים — והיא האגם המתוק הנמוך ביותר בעולם!',
  },
  {
    questionHe: 'איזו חברה מפעילה את משגרי ה-Falcon 9 שחוזרים לנחות אנכית?',
    optionsHe: ['NASA', 'Blue Origin', 'SpaceX', 'ESA'],
    correctIndex: 2,
    funFactHe: 'השלב הראשון של Falcon 9 יכול לטוס ולנחות עשרות פעמים, מה ששינה את תעשיית החלל.',
  },
  {
    questionHe: 'באיזו עיר בישראל הוקם הטכניון בשנת 1924?',
    optionsHe: ['ירושלים', 'תל אביב', 'חיפה', 'באר שבע'],
    correctIndex: 2,
    funFactHe: 'הטכניון בחיפה היה המוסד האקדמי הראשון בארץ ישראל.',
  },
  {
    questionHe: 'מה משמעות הביטוי "סוואדי קאפ / קה" בתאילנדית?',
    optionsHe: ['תודה רבה', 'שלום וברכה', 'איפה החוף?', 'בתיאבון'],
    correctIndex: 1,
    funFactHe: 'זו ברכת השלום והפרידה הנפוצה ביותר בתאילנד — ותמיד מלווה בחיוך חם.',
    communityTip: {
      labelHe: 'שומרים על חיבור יציב בדרכים? הטבת VPN וגלישה מאובטחת למטיילים',
      offerId: 'travel-vpn-shield',
    },
  },
  {
    questionHe: 'איזה כוכב לכת במערכת השמש שלנו מכונה "כוכב הלכת האדום"?',
    optionsHe: ['נוגה', 'צדק', 'מאדים', 'שבתאי'],
    correctIndex: 2,
    funFactHe: 'הצבע האדמדם של מאדים נובע מתחמוצת ברזל (חלודה) המכסה את הקרקע שלו.',
  },
];

const HEBREW_WORD_BANK = ['שלווה', 'חופשה', 'מסיבה', 'כוכבם', 'מוזיק', 'אהבות', 'שקיעה', 'ירחית', 'גלישה', 'קפיצה'].map(
  (w) => (w.length === 5 ? w : 'שקיעה'),
);
const VALID_5_HEBREW_WORDS = ['שקיעה', 'חופשה', 'מסיבה', 'שלווה', 'גלישה', 'קפיצה', 'תאילנ', 'מתוקה', 'חברה', 'זריחה'].filter(
  (w) => w.length === 5,
);
const HEBREW_KEYBOARD_ROWS = [
  ['ק', 'ר', 'א', 'ט', 'ו', 'ן', 'ם', 'פ'],
  ['ש', 'ד', 'ג', 'כ', 'ע', 'י', 'ח', 'ל', 'ך', 'ף'],
  ['ז', 'ס', 'ב', 'ה', 'נ', 'מ', 'צ', 'ת', 'ץ'],
];

const MEMORY_CARDS_BASE = [
  { key: 'monkey', emoji: '🐒', labelHe: 'קוף ג׳ונגל' },
  { key: 'bird', emoji: '🦜', labelHe: 'ציפור טרופית' },
  { key: 'rabbit', emoji: '🐇', labelHe: 'ארנבון' },
  { key: 'turtle', emoji: '🐢', labelHe: 'צב ים' },
  { key: 'fox', emoji: '🦊', labelHe: 'שועל מדבר' },
  { key: 'gecko', emoji: '🦎', labelHe: 'שממית זהובה' },
];

const SCORES_KEY = 'chatfxp_games_best_v1';

interface SavedScores {
  triviaBest: number;
  reflexBest: number;
  memoryBestMoves: number;
  wordWins: number;
}

function loadScores(): SavedScores {
  try {
    const raw = window.localStorage.getItem(SCORES_KEY);
    if (!raw) return { triviaBest: 0, reflexBest: 0, memoryBestMoves: 0, wordWins: 0 };
    return { triviaBest: 0, reflexBest: 0, memoryBestMoves: 0, wordWins: 0, ...JSON.parse(raw) };
  } catch {
    return { triviaBest: 0, reflexBest: 0, memoryBestMoves: 0, wordWins: 0 };
  }
}

function buildWordleEmojiGrid(guesses: string[], secretWord: string): string {
  return guesses
    .map((guess) =>
      Array.from({ length: 5 }, (_, i) => {
        const ch = guess[i];
        if (secretWord[i] === ch) return '🟩';
        if (ch && secretWord.includes(ch)) return '🟨';
        return '⬜';
      }).join(''),
    )
    .join('\n');
}

export function GamesHubSubsite({
  onAwardXp,
  liveTriviaQuestion,
  animalsDb = [],
  currentUserName,
  currentUserAvatar,
  currentUserCity,
  currentUserStreak = 1,
  currentUserKarma = 0,
}: GamesHubSubsiteProps) {
  const [activeGame, setActiveGame] = useState<GameTabId>('trivia');
  const [scores, setScores] = useState<SavedScores>(() => loadScores());
  const [missions, setMissions] = useState<DailyMissionsState>(() => loadDailyMissions());
  const [showAllLeaderboard, setShowAllLeaderboard] = useState(false);
  const [sessionXpEarned, setSessionXpEarned] = useState(0);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const awardLocalAndParentXp = useCallback(
    (amount: number, reasonHe: string) => {
      if (amount > 0) {
        setSessionXpEarned((prev) => prev + amount);
      }
      onAwardXp?.(amount, reasonHe);
    },
    [onAwardXp],
  );

  const trackMission = useCallback((id: DailyMissionId, amount = 1, mode: 'add' | 'max' = 'add') => {
    setMissions(bumpDailyMission(id, amount, mode));
  }, []);

  const handleClaimMission = useCallback(
    (id: DailyMissionId) => {
      const res = claimDailyMission(id);
      setMissions(res.state);
      if (res.xpAwarded > 0) {
        awardLocalAndParentXp(res.xpAwarded, 'השלמת משימה יומית!');
      }
    },
    [awardLocalAndParentXp],
  );

  const handleWhatsAppShare = useCallback((messageText: string) => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(messageText)}`;
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(messageText).catch(() => {
        // ignore clipboard denial
      });
      copied = true;
    }
    // Use an anchor link click rather than window.open to respect iframe constraints safely
    try {
      const a = document.createElement('a');
      a.href = waUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      // clipboard fallback already ran
    }
    setShareFeedback(copied ? 'האתגר הועתק ונפתח לשיתוף בווטסאפ!' : 'נפתח לשיתוף בווטסאפ!');
    window.setTimeout(() => setShareFeedback(null), 3200);
  }, []);

  const playerCompositeScore = useMemo(
    () =>
      scores.triviaBest +
      scores.reflexBest * 2 +
      scores.wordWins * 240 +
      (scores.memoryBestMoves > 0 ? Math.max(120, 480 - scores.memoryBestMoves * 10) : 0) +
      currentUserKarma * 3,
    [scores, currentUserKarma],
  );

  const leaderboard = useMemo(
    () =>
      buildLive50ProfileLeaderboard({
        currentUserName,
        currentUserAvatar,
        currentUserCity,
        currentUserScore: playerCompositeScore,
        currentUserStreak,
      }),
    [currentUserName, currentUserAvatar, currentUserCity, playerCompositeScore, currentUserStreak],
  );

  const myRank = useMemo(
    () => leaderboard.findIndex((e) => e.isCurrentUser) + 1,
    [leaderboard],
  );

  // Motivating Rank Progress Pill (replaces demotivating "#51 / 51" label!)
  const motivatingRankPill = useMemo(() => {
    if (myRank > 0 && myRank <= 10) {
      return `🏆 מקום #${myRank} בטופ 10 · רצף ${currentUserStreak} ימים`;
    }
    const targetTier = myRank <= 20 ? 10 : myRank <= 35 ? 20 : 30;
    const targetEntry = leaderboard[Math.max(0, targetTier - 1)];
    const gapScore = targetEntry ? Math.max(15, targetEntry.score - playerCompositeScore) : 105;
    const xpNeeded = Math.max(15, Math.min(95, Math.round(gapScore / 3)));
    if (currentUserStreak >= 3 && myRank > 30) {
      return `🔥 ברצף ${currentUserStreak} ימים · עוד ${xpNeeded} XP לטופ ${targetTier}`;
    }
    return `🔥 עוד ${xpNeeded} XP לעלייה לטופ ${targetTier}`;
  }, [myRank, currentUserStreak, leaderboard, playerCompositeScore]);

  const claimableMissionsCount = useMemo(
    () =>
      DAILY_MISSION_SPECS.filter(
        (m) => (missions.progress[m.id] || 0) >= m.target && !missions.claimed[m.id],
      ).length,
    [missions],
  );

  const completedMissionsCount = useMemo(
    () =>
      DAILY_MISSION_SPECS.filter(
        (m) => (missions.progress[m.id] || 0) >= m.target || Boolean(missions.claimed[m.id]),
      ).length,
    [missions],
  );

  const totalEarnedXp = useMemo(
    () =>
      sessionXpEarned +
      currentUserKarma +
      scores.wordWins * 40 +
      Math.round(scores.triviaBest / 10) +
      Math.round(scores.reflexBest / 5),
    [sessionXpEarned, currentUserKarma, scores],
  );

  const perksVaultUnlocked = completedMissionsCount >= 1 || totalEarnedXp >= 50;
  const activeUnlockedPerks = useMemo(() => {
    if (!perksVaultUnlocked) return [];
    const matched = EARNED_PERK_OFFERS.filter((p) => totalEarnedXp >= p.minXp);
    return matched.length > 0 ? matched.slice(0, 2) : EARNED_PERK_OFFERS.slice(0, 2);
  }, [perksVaultUnlocked, totalEarnedXp]);

  const saveScore = useCallback((patch: Partial<SavedScores>) => {
    setScores((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SCORES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // --- 1. TRIVIA BLITZ ---
  const triviaDeck = useMemo<TriviaItem[]>(() => {
    const list: TriviaItem[] = [];
    if (liveTriviaQuestion && liveTriviaQuestion.optionsHe?.length === 4) {
      list.push(liveTriviaQuestion);
    }
    return [...list, ...BUILTIN_TRIVIA];
  }, [liveTriviaQuestion]);

  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [triviaAnsweredCount, setTriviaAnsweredCount] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  const currentTrivia = triviaDeck[triviaIdx % triviaDeck.length];

  const handleTriviaPick = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    setTriviaAnsweredCount((c) => c + 1);
    const correct = optIdx === currentTrivia.correctIndex;
    if (correct) {
      const nextStreak = triviaStreak + 1;
      const pts = 100 * Math.min(3, nextStreak);
      const nextScore = triviaScore + pts;
      setTriviaStreak(nextStreak);
      setTriviaScore(nextScore);
      if (nextScore > scores.triviaBest) saveScore({ triviaBest: nextScore });
      trackMission('trivia_3', 1, 'add');
      awardLocalAndParentXp(15 + nextStreak * 5, `תשובה נכונה בטריוויה! רצף ${nextStreak}`);
    } else {
      setTriviaStreak(0);
    }
  };

  const nextTrivia = () => {
    setSelectedOpt(null);
    setTriviaIdx((i) => (i + 1) % triviaDeck.length);
  };

  // --- 2. REFLEX DASH ---
  const [reflexRunning, setReflexRunning] = useState(false);
  const [reflexTimeLeft, setReflexTimeLeft] = useState(20);
  const [reflexScore, setReflexScore] = useState(0);
  const [reflexCombo, setReflexCombo] = useState(0);
  const [targetPos, setTargetPos] = useState({ x: 50, y: 50, isGold: false });

  const spawnTarget = useCallback(() => {
    setTargetPos({
      x: 12 + Math.floor(Math.random() * 76),
      y: 16 + Math.floor(Math.random() * 68),
      isGold: Math.random() < 0.25,
    });
  }, []);

  useEffect(() => {
    if (!reflexRunning) return;
    if (reflexTimeLeft <= 0) {
      setReflexRunning(false);
      if (reflexScore > scores.reflexBest) {
        saveScore({ reflexBest: reflexScore });
      }
      if (reflexScore > 0) {
        trackMission('reflex_100', reflexScore, 'max');
        awardLocalAndParentXp(Math.min(60, Math.round(reflexScore / 15)), 'סיימת סבב בצייד האור!');
      }
      return;
    }
    const id = window.setTimeout(() => setReflexTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [reflexRunning, reflexTimeLeft, reflexScore, scores.reflexBest, saveScore, trackMission, awardLocalAndParentXp]);

  const startReflex = () => {
    setReflexScore(0);
    setReflexCombo(0);
    setReflexTimeLeft(20);
    setReflexRunning(true);
    spawnTarget();
  };

  const hitReflexTarget = () => {
    if (!reflexRunning) return;
    const nextCombo = reflexCombo + 1;
    const gain = (targetPos.isGold ? 25 : 10) + Math.min(15, nextCombo * 2);
    setReflexCombo(nextCombo);
    setReflexScore((s) => s + gain);
    spawnTarget();
  };

  // --- 3. JUNGLE MEMORY MATCH ---
  const buildShuffledDeck = useCallback(() => {
    const doubled = [...MEMORY_CARDS_BASE, ...MEMORY_CARDS_BASE].map((c, idx) => ({
      ...c,
      uid: `${c.key}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    }));
    for (let i = doubled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
    }
    return doubled;
  }, []);

  const [memDeck, setMemDeck] = useState(() => buildShuffledDeck());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [matchedKeys, setMatchedKeys] = useState<Set<string>>(() => new Set());
  const [memMoves, setMemMoves] = useState(0);
  const [unlockedFact, setUnlockedFact] = useState<string>('');

  const resetMemory = () => {
    setMemDeck(buildShuffledDeck());
    setFlippedIndices([]);
    setMatchedKeys(new Set());
    setMemMoves(0);
    setUnlockedFact('');
  };

  const handleCardFlip = (idx: number) => {
    const card = memDeck[idx];
    if (!card || matchedKeys.has(card.key) || flippedIndices.includes(idx) || flippedIndices.length >= 2) {
      return;
    }
    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = memMoves + 1;
      setMemMoves(nextMoves);
      const [a, b] = nextFlipped;
      if (memDeck[a].key === memDeck[b].key) {
        const nextMatched = new Set(matchedKeys);
        nextMatched.add(memDeck[a].key);
        setMatchedKeys(nextMatched);
        setFlippedIndices([]);
        const animalInfo = animalsDb.find((an) => an.speciesKey === memDeck[a].key);
        if (animalInfo) {
          setUnlockedFact(`${animalInfo.nameHe}: ${animalInfo.factHe}`);
        }
        if (nextMatched.size === MEMORY_CARDS_BASE.length) {
          if (scores.memoryBestMoves === 0 || nextMoves < scores.memoryBestMoves) {
            saveScore({ memoryBestMoves: nextMoves });
          }
          trackMission('memory_win', 1, 'max');
          awardLocalAndParentXp(35, 'ניצחון במשחק זיכרון הג׳ונגל!');
        }
      } else {
        window.setTimeout(() => setFlippedIndices([]), 650);
      }
    }
  };

  // --- 4. HEBREW 5-LETTER WORDLE ---
  const [wordIndex, setWordIndex] = useState(() => new Date().getDate() % Math.max(1, VALID_5_HEBREW_WORDS.length));
  const secretWord = VALID_5_HEBREW_WORDS[wordIndex % VALID_5_HEBREW_WORDS.length] || HEBREW_WORD_BANK[0];
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const wordSolved = guesses.includes(secretWord);
  const wordLost = !wordSolved && guesses.length >= 6;

  const submitWordGuess = () => {
    if (wordSolved || wordLost || currentGuess.length !== 5) return;
    const next = [...guesses, currentGuess];
    setGuesses(next);
    setCurrentGuess('');
    if (currentGuess === secretWord) {
      saveScore({ wordWins: scores.wordWins + 1 });
      trackMission('word_play', 1, 'max');
      awardLocalAndParentXp(40, 'פיצחת את מילת היום בעברית!');
    } else if (next.length >= 1) {
      trackMission('word_play', 1, 'max');
    }
  };

  const resetWordle = () => {
    setWordIndex((i) => (i + 1) % VALID_5_HEBREW_WORDS.length);
    setGuesses([]);
    setCurrentGuess('');
  };

  const gameTabs: Array<{ id: GameTabId; labelHe: string; subHe: string; icon: typeof Brain }> = [
    { id: 'trivia', labelHe: 'טריוויה חיה', subHe: 'שאלות מהארץ והעולם', icon: Brain },
    { id: 'reflex', labelHe: 'צייד האור', subHe: 'אתגר רפלקס 20 שניות', icon: Zap },
    { id: 'memory', labelHe: 'זיכרון הג׳ונגל', subHe: 'חיות ועובדות טבע', icon: Grid2x2 },
    { id: 'wordhe', labelHe: 'מילת היום', subHe: '5 אותיות בעברית', icon: Sparkles },
    {
      id: 'leaderboard',
      labelHe: 'טבלת מובילים',
      subHe: myRank <= 15 ? `מקום #${myRank} · טופ 15` : `בדרך לטופ 30`,
      icon: Trophy,
    },
  ];

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto pb-24 md:pb-12" dir="rtl">
      {/* Arcade Hero */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-l from-[#0a3c2b] via-[#0f5e43] to-[#7c4d12] text-white p-5 sm:p-7 shadow-xl border border-amber-300/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
              <Gamepad2 className="w-4 h-4" />
              <span>מתחם המשחקים והאתגרים · שיאים ונקודות</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              קחו הפסקה כיפית, שברו שיאים וצברו נקודות
            </h1>
            <p className="text-sm text-emerald-100/90 max-w-2xl">
              ארבעה משחקים מהירים בעברית שמתעדכנים עם טריוויה חיה, אתגרים לחבר׳ה וכספת הטבות לשחקנים פעילים.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/12 border border-white/15 px-3.5 py-2.5 text-center">
              <div className="text-[10px] text-amber-200 font-bold">שיא טריוויה</div>
              <div className="text-lg font-mono font-extrabold">{scores.triviaBest}</div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/15 px-3.5 py-2.5 text-center">
              <div className="text-[10px] text-emerald-200 font-bold">שיא רפלקס</div>
              <div className="text-lg font-mono font-extrabold">{scores.reflexBest}</div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/15 px-3.5 py-2.5 text-center">
              <div className="text-[10px] text-sky-200 font-bold">מילות היום</div>
              <div className="text-lg font-mono font-extrabold">{scores.wordWins}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Share toast feedback */}
      {shareFeedback && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-600 text-white px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2 shadow-md"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{shareFeedback}</span>
        </div>
      )}

      {/* Daily Missions Bar + Earned Perks Vault ("כספת ההטבות") */}
      <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              משימות יומיות לקהילה
            </h2>
            {claimableMissionsCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-extrabold tabular-nums">
                {claimableMissionsCount} לאיסוף
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-700/50 text-[11px] font-bold text-amber-800 dark:text-amber-200 tabular-nums">
            {motivatingRankPill}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {DAILY_MISSION_SPECS.map((m) => {
            const val = missions.progress[m.id] || 0;
            const done = val >= m.target;
            const claimed = Boolean(missions.claimed[m.id]);
            const pct = Math.min(100, Math.round((val / m.target) * 100));
            return (
              <div
                key={m.id}
                className={`rounded-2xl p-3 border transition-colors flex flex-col justify-between gap-2 ${
                  claimed
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
                    : done
                      ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60'
                      : 'bg-[#f6f4ee] dark:bg-[#132922] border-[#e2e5dc] dark:border-[#1c352c]'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {m.titleHe}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#0f5e43] dark:text-emerald-300 shrink-0">
                      +{m.xpReward} XP
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                    {m.descHe}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        claimed ? 'bg-emerald-500' : done ? 'bg-amber-500' : 'bg-[#0f5e43]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {claimed ? (
                    <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>נאסף</span>
                    </div>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => handleClaimMission(m.id)}
                      className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold transition-colors cursor-pointer"
                    >
                      אסוף פרס (+{m.xpReward} XP)
                    </button>
                  ) : (
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {val} / {m.target}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Earned Perks Vault ("כספת ההטבות") — unlocks gently after 1 quest or 50+ XP */}
        <div className="pt-3 border-t border-[#e8ebe3] dark:border-[#1c352c]">
          {perksVaultUnlocked ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                  <Gift className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>🎁 הטבה שנפתחה · כספת ההטבות לשחקנים פעילים</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  פתוחה עבורך ({totalEarnedXp} XP)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {activeUnlockedPerks.map((perk) => (
                  <a
                    key={perk.id}
                    href={`/go/${perk.offerId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl px-3.5 py-2.5 bg-gradient-to-l from-amber-50/90 via-[#FCF7EE] to-emerald-50/70 dark:from-amber-950/35 dark:via-[#14251e] dark:to-emerald-950/30 border border-amber-300/60 dark:border-amber-600/35 hover:border-amber-500 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 flex items-center justify-center text-lg shrink-0">
                        {perk.emoji}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          {perk.badgeHe}
                        </div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {perk.titleHe}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {perk.subtitleHe}
                        </div>
                      </div>
                    </div>
                    <span className="h-7 px-2.5 rounded-lg bg-[#0f5e43] group-hover:bg-[#0a4632] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors">
                      <span>{perk.ctaHe}</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl px-3.5 py-2.5 bg-[#f6f4ee]/90 dark:bg-[#132922]/80 border border-dashed border-amber-400/50 dark:border-amber-600/35 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-bold">כספת ההטבות:</span>
                <span className="text-slate-600 dark:text-slate-300">
                  השלימו משימה אחת או צברו עוד {Math.max(5, 50 - totalEarnedXp)} XP לפתיחת הטבות VIP (טיסות, iHerb, VPN וקפה)
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                {Math.min(50, totalEarnedXp)} / 50 XP
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Game Switcher */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {gameTabs.map((g) => {
          const Icon = g.icon;
          const act = activeGame === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGame(g.id)}
              className={`rounded-2xl p-3.5 text-right border transition-all flex items-center gap-3 ${
                act
                  ? 'bg-[#0f5e43] text-white border-[#0f5e43] shadow-md'
                  : 'bg-white dark:bg-[#0d1e19] text-slate-800 dark:text-slate-100 border-[#e2e5dc] dark:border-[#1c352c] hover:border-amber-400'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  act ? 'bg-white/15 text-amber-300' : 'bg-[#f6f4ee] dark:bg-[#132922] text-[#0f5e43] dark:text-emerald-400'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold truncate">{g.labelHe}</div>
                <div className={`text-[11px] truncate ${act ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {g.subHe}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ACTIVE GAME CANVAS */}
      <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-5 sm:p-7 shadow-sm">
        {/* 1. TRIVIA */}
        {activeGame === 'trivia' && currentTrivia && (
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0f5e43] dark:text-emerald-400">
                <Trophy className="w-4 h-4 text-[#c79236]" />
                <span>ניקוד: {triviaScore}</span>
              </div>
              {triviaStreak > 0 && (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-extrabold">
                  <Flame className="w-3.5 h-3.5" />
                  <span>רצף {triviaStreak}x</span>
                </div>
              )}
            </div>

            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {currentTrivia.questionHe}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentTrivia.optionsHe.map((opt, idx) => {
                const isPicked = selectedOpt === idx;
                const isCorrect = idx === currentTrivia.correctIndex;
                let btnStyle =
                  'bg-[#f6f4ee] dark:bg-[#132922] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-900 dark:text-white border-[#e2e5dc] dark:border-[#1c352c]';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-600 text-white border-emerald-600 shadow-md';
                  } else if (isPicked) {
                    btnStyle = 'bg-rose-600 text-white border-rose-600';
                  } else {
                    btnStyle = 'bg-slate-100 dark:bg-slate-900 text-slate-400 border-transparent opacity-60';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleTriviaPick(idx)}
                    className={`px-4 py-3.5 rounded-2xl border text-right text-sm font-bold transition-all ${btnStyle}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    <span className="font-extrabold text-[#0f5e43] dark:text-emerald-400 ml-1">הידעת?</span>
                    {currentTrivia.funFactHe}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {triviaAnsweredCount >= 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleWhatsAppShare(
                            `🧠 צברתי ${triviaScore} נקודות${triviaStreak > 1 ? ` (רצף ${triviaStreak}x 🔥)` : ''} בטריוויה החיה של ChatFXP!\nחושבים שתצליחו לעקוף אותי?\nhttps://chatfxp.com`,
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-emerald-900 dark:text-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>שתף אתגר בווטסאפ</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={nextTrivia}
                      className="px-4 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs font-extrabold"
                    >
                      לשאלה הבאה →
                    </button>
                  </div>
                </div>

                {/* Subtle 1-line Contextual Community Tip */}
                {currentTrivia.communityTip && (
                  <a
                    href={`/go/${currentTrivia.communityTip.offerId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-700/35 text-xs text-amber-950 dark:text-amber-200 hover:border-amber-400 transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="font-bold shrink-0">💡 טיפ קהילה:</span>
                      <span className="truncate">{currentTrivia.communityTip.labelHe}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. REFLEX DASH */}
        {activeGame === 'reflex' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-sm font-extrabold">
                <span className="text-[#0f5e43] dark:text-emerald-400 font-mono">ניקוד: {reflexScore}</span>
                <span className="text-amber-600 dark:text-amber-400 font-mono">רצף: {reflexCombo}x</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono font-extrabold text-slate-700 dark:text-slate-200">
                  {reflexTimeLeft} שנ׳
                </span>
                <button
                  type="button"
                  onClick={startReflex}
                  className="px-4 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs font-extrabold"
                >
                  {reflexRunning ? 'התחל מחדש' : 'התחל אתגר!'}
                </button>
              </div>
            </div>

            <div className="relative h-72 sm:h-80 rounded-2xl bg-gradient-to-br from-[#071a14] via-[#0d281f] to-[#1a1508] border border-emerald-500/25 overflow-hidden select-none">
              {reflexRunning ? (
                <button
                  type="button"
                  onClick={hitReflexTarget}
                  style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
                  aria-label="מטרה"
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-transform ${
                    targetPos.isGold
                      ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-amber-400/50'
                      : 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-emerald-400/50'
                  }`}
                >
                  {targetPos.isGold ? <Crown className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
                </button>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center p-4">
                  <Zap className="w-10 h-10 text-amber-300" />
                  <div className="text-base font-extrabold text-white">
                    {reflexScore > 0 ? `כל הכבוד! צברת ${reflexScore} נקודות` : 'לחצו כמה שיותר מהר על כדורי האור'}
                  </div>
                  <p className="text-xs text-emerald-100/80">כדור זהב מעניק נקודות כפולות!</p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={startReflex}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold"
                    >
                      {reflexScore > 0 ? 'שחק שוב' : 'שחק עכשיו'}
                    </button>
                    {reflexScore > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleWhatsAppShare(
                            `⚡ שברתי ${reflexScore} נקודות ב-20 שניות ב״צייד האור״ של ChatFXP! (רצף ${reflexCombo}x 🔥)\nנראה אתכם מהירים יותר:\nhttps://chatfxp.com`,
                          )
                        }
                        className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>שתף אתגר בווטסאפ</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. JUNGLE MEMORY MATCH */}
        {activeGame === 'memory' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                מהלכים: <span className="font-mono text-slate-900 dark:text-white">{memMoves}</span> · זוגות שנמצאו:{' '}
                <span className="font-mono text-[#0f5e43] dark:text-emerald-400">
                  {matchedKeys.size}/{MEMORY_CARDS_BASE.length}
                </span>
              </div>
              <button
                type="button"
                onClick={resetMemory}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#132922] text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ערבב מחדש</span>
              </button>
            </div>

            {unlockedFact && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 font-medium">
                {unlockedFact}
              </div>
            )}

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {memDeck.map((card, idx) => {
                const revealed = matchedKeys.has(card.key) || flippedIndices.includes(idx);
                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => handleCardFlip(idx)}
                    className={`h-24 rounded-2xl border text-center flex flex-col items-center justify-center gap-1 transition-all ${
                      matchedKeys.has(card.key)
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400/60'
                        : revealed
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400/60'
                          : 'bg-gradient-to-br from-[#0f5e43] to-[#0a3c2b] border-[#0f5e43] text-amber-300 hover:brightness-110'
                    }`}
                  >
                    {revealed ? (
                      <>
                        <span className="text-3xl">{card.emoji}</span>
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                          {card.labelHe}
                        </span>
                      </>
                    ) : (
                      <Sparkles className="w-5 h-5" />
                    )}
                  </button>
                );
              })}
            </div>

            {matchedKeys.size === MEMORY_CARDS_BASE.length && (
              <div className="rounded-2xl bg-emerald-600 text-white p-4 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-extrabold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>אלוף! סיימת ב-{memMoves} מהלכים</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleWhatsAppShare(
                        `🦜 סיימתי את משחק זיכרון הג׳ונגל ב-ChatFXP ב-${memMoves} מהלכים בלבד! תנסו לשבור את השיא:\nhttps://chatfxp.com`,
                      )
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>שתף בווטסאפ</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetMemory}
                    className="px-4 py-1.5 rounded-xl bg-white text-[#0f5e43] text-xs font-extrabold"
                  >
                    סבב נוסף
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. HEBREW 5-LETTER WORDLE */}
        {activeGame === 'wordhe' && (
          <div className="max-w-lg mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                נחשו מילה בעברית בת 5 אותיות (6 ניסיונות)
              </div>
              <button
                type="button"
                onClick={resetWordle}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#132922] text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>מילה חדשה</span>
              </button>
            </div>

            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, rowIdx) => {
                const isSubmitted = rowIdx < guesses.length;
                const word = isSubmitted
                  ? guesses[rowIdx]
                  : rowIdx === guesses.length
                    ? currentGuess
                    : '';
                return (
                  <div key={rowIdx} className="grid grid-cols-5 gap-2">
                    {Array.from({ length: 5 }, (_, colIdx) => {
                      const ch = word[colIdx] || '';
                      let boxClass =
                        'bg-[#f6f4ee] dark:bg-[#132922] border-[#e2e5dc] dark:border-[#1c352c] text-slate-900 dark:text-white';
                      if (isSubmitted && ch) {
                        if (secretWord[colIdx] === ch) {
                          boxClass = 'bg-emerald-600 border-emerald-600 text-white';
                        } else if (secretWord.includes(ch)) {
                          boxClass = 'bg-amber-500 border-amber-500 text-white';
                        } else {
                          boxClass = 'bg-slate-400 dark:bg-slate-700 border-slate-400 dark:border-slate-700 text-white';
                        }
                      }
                      return (
                        <div
                          key={colIdx}
                          className={`h-12 rounded-xl border-2 flex items-center justify-center text-lg font-extrabold ${boxClass}`}
                        >
                          {ch}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {(wordSolved || wordLost) && (
              <div
                className={`rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs font-extrabold ${
                  wordSolved
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                <span>
                  {wordSolved ? `בול פגיעה! המילה היא "${secretWord}"` : `המילה הייתה "${secretWord}" — נסו מילה חדשה!`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const grid = buildWordleEmojiGrid(guesses, secretWord);
                    const headline = wordSolved
                      ? `✨ פיצחתי את מילת היום בעברית ב-${guesses.length}/6 ניסיונות!`
                      : `🧩 ניסיתי את מילת היום בעברית ב-ChatFXP — נראה אתכם מצליחים!`;
                    handleWhatsAppShare(`${headline}\n${grid}\nhttps://chatfxp.com`);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>שתף אתגר בווטסאפ</span>
                </button>
              </div>
            )}

            {/* On-screen Hebrew keyboard */}
            <div className="space-y-1.5 pt-1">
              {HEBREW_KEYBOARD_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="flex items-center justify-center gap-1 flex-wrap">
                  {row.map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      disabled={wordSolved || wordLost}
                      onClick={() => {
                        if (currentGuess.length < 5) setCurrentGuess((g) => g + letter);
                      }}
                      className="w-8 sm:w-9 h-10 rounded-xl bg-slate-100 dark:bg-[#132922] hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-slate-900 dark:text-white text-sm font-bold transition-colors"
                    >
                      {letter}
                    </button>
                  ))}
                </div>
              ))}
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={currentGuess.length !== 5 || wordSolved || wordLost}
                  onClick={submitWordGuess}
                  className="px-5 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] disabled:opacity-40 text-white text-xs font-extrabold"
                >
                  בדוק מילה
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentGuess((g) => g.slice(0, -1))}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold"
                >
                  מחק אות
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. 50-PROFILE LIVE LEADERBOARD */}
        {activeGame === 'leaderboard' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#0f5e43] dark:text-emerald-400" />
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    טבלת המובילים החיה ({leaderboard.length} שחקנים)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    כוללת את כל 50 חברי הקהילה הפעילים ואת הדירוג שלך בזמן אמת
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAllLeaderboard((v) => !v)}
                className="min-h-[36px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#132922] text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
              >
                {showAllLeaderboard ? 'הצג טופ 15' : `הצג את כל ${leaderboard.length}`}
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#1c352c] rounded-2xl border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden">
              {(showAllLeaderboard ? leaderboard : leaderboard.slice(0, 15)).map((entry, idx) => {
                const rank = idx + 1;
                const isTop3 = rank <= 3;
                return (
                  <div
                    key={entry.uid}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                      entry.isCurrentUser
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-inset ring-emerald-400/50'
                        : isTop3
                          ? 'bg-amber-50/40 dark:bg-amber-950/15'
                          : 'bg-white dark:bg-[#0d1e19]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 ${
                          rank === 1
                            ? 'bg-amber-400 text-slate-950'
                            : rank === 2
                              ? 'bg-slate-300 text-slate-900'
                              : rank === 3
                                ? 'bg-amber-700/80 text-white'
                                : 'bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {rank <= 3 ? <Medal className="w-3.5 h-3.5" /> : rank}
                      </div>
                      <UserAvatar src={entry.avatarUrl} name={entry.displayName} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {entry.displayName}
                          </span>
                          {entry.isCurrentUser && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#0f5e43] text-white text-[10px] font-bold shrink-0">
                              את/ה
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {entry.city} · רמה {entry.level} · {entry.topGameHe}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-left">
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        <Flame className="w-3 h-3" />
                        {entry.streakDays} ימים
                      </span>
                      <span className="font-mono font-extrabold text-sm text-[#0f5e43] dark:text-emerald-300 tabular-nums">
                        {entry.score.toLocaleString('he-IL')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
