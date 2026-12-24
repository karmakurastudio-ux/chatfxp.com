import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  Instagram,
  Lock,
  MapPin,
  RefreshCw,
  Sparkles,
  Star,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../types/portal';
import { compressImageFileToDataUrl, resolveLocalImageSrc, saveLocalPhoto } from '../utils/richContent';

export interface InstagramDatingResult {
  instagramHandle: string;
  showInstagramGrid: boolean;
  hideHandleUntilMatch: boolean;
  gridPhotos: string[];
  bioHe: string;
  icebreakerHe: string;
  suggestedInterests: string[];
}

interface InstagramDatingBuilderModalProps {
  open: boolean;
  cityHe: string;
  displayName?: string;
  age?: number;
  initialHandle?: string;
  initialShowGrid?: boolean;
  initialHideHandleUntilMatch?: boolean;
  initialGridPhotos?: string[];
  onClose: () => void;
  onApply: (result: InstagramDatingResult) => void;
}

const VIBE_OPTIONS = [
  'קליל, ספונטני ואמיתי',
  'אוהב/ת מוזיקה, הופעות ולילה',
  'שקט, עמוק, קפה וספרים',
  'ספורטיבי, ים, טיולים והרפתקאות',
] as const;

const WEEKEND_OPTIONS = [
  'ים, קפה וטיול בשקיעה',
  'בר טוב, הופעה חיה וריקודים',
  'ארוחת שישי ביתית וסרט מעולה',
  'טיסה ספונטנית או סופ״ש בצפון',
] as const;

const GOAL_OPTIONS = [
  'קשר רציני וארוך טווח',
  'חברות אמיתית ושיחה טובה',
  'דייטים קלילים וליהנות מהדרך',
  'שותפים לטיולים ותחביבים',
] as const;

const SMART_INTEREST_POOL = [
  'קפה',
  'טיולים',
  'מוזיקה',
  'צילום',
  'ספורט',
  'קולינריה',
  'חיי לילה',
  'גיימינג',
  'תרבות',
  'תאילנד וטיולים',
  'בעלי חיים',
  'סטנדאפ',
] as const;

const CURATED_MOOD_PACKS: ReadonlyArray<{
  id: string;
  labelHe: string;
  photos: string[];
  interests: string[];
}> = [
  {
    id: 'beach',
    labelHe: 'ים ותאילנד',
    photos: [
      GENERATED_ASSETS.partnersThailandBeach,
      GENERATED_ASSETS.proudTelAviv,
      GENERATED_ASSETS.nightlifeTlvClub,
      GENERATED_ASSETS.motorsRoad,
    ],
    interests: ['תאילנד וטיולים', 'טיולים', 'צילום', 'מוזיקה'],
  },
  {
    id: 'night',
    labelHe: 'לילה ותל אביב',
    photos: [
      GENERATED_ASSETS.nightlifeTlvClub,
      GENERATED_ASSETS.proudTelAviv,
      GENERATED_ASSETS.heroTech,
      GENERATED_ASSETS.partnersThailandBeach,
    ],
    interests: ['חיי לילה', 'מוזיקה', 'קולינריה', 'סטנדאפ'],
  },
  {
    id: 'urban',
    labelHe: 'קפה ואורבני',
    photos: [
      GENERATED_ASSETS.heroTech,
      GENERATED_ASSETS.motorsRoad,
      GENERATED_ASSETS.proudTelAviv,
      GENERATED_ASSETS.partnersThailandBeach,
    ],
    interests: ['קפה', 'תרבות', 'צילום', 'ספורט'],
  },
];

function buildLocalBioVariant(
  cityHe: string,
  vibe: string,
  weekendPlan: string,
  goal: string,
  variant: number,
): { bioHe: string; icebreakerHe: string } {
  const bios = [
    `מ${cityHe}, עם וייב ${vibe}. בסופ״ש תמצאו אותי ב${weekendPlan}, ואשמח להכיר אנשים אמיתיים ל${goal}.`,
    `חיים בין ${weekendPlan} לשיחות טובות על קפה ✨ (${cityHe}). אנרגיה ${vibe}, מחפש/ת ${goal}.`,
    `אם גם אתם בעניין של ${weekendPlan} ואוהבים אנשים עם וייב ${vibe} — כבר יש לנו התחלה מעולה. מ${cityHe}, פתוח/ה ל${goal}.`,
  ];
  const openers = [
    `אם היינו בוחרים יעד ספונטני לסופ״ש — ${weekendPlan} או משהו מפתיע?`,
    `השאלה הכי חשובה: קפה שקט בשקיעה או ערב של מוזיקה וצחוקים?`,
    `ספר/י לי על הדבר הכי כיף שעשית לאחרונה ב${cityHe} או בטיול האחרון!`,
  ];
  return {
    bioHe: bios[variant % bios.length],
    icebreakerHe: openers[variant % openers.length],
  };
}

export function InstagramDatingBuilderModal({
  open,
  cityHe,
  displayName = 'את/ה',
  age = 27,
  initialHandle = '',
  initialShowGrid = true,
  initialHideHandleUntilMatch = true,
  initialGridPhotos = [],
  onClose,
  onApply,
}: InstagramDatingBuilderModalProps) {
  const [instagramHandle, setInstagramHandle] = useState(initialHandle);
  const [showInstagramGrid, setShowInstagramGrid] = useState(initialShowGrid);
  const [hideHandleUntilMatch, setHideHandleUntilMatch] = useState(initialHideHandleUntilMatch);
  const [gridPhotos, setGridPhotos] = useState<string[]>(
    initialGridPhotos.length > 0 ? initialGridPhotos : CURATED_MOOD_PACKS[0].photos.slice(0, 3),
  );
  const [vibe, setVibe] = useState<string>(VIBE_OPTIONS[0]);
  const [weekendPlan, setWeekendPlan] = useState<string>(WEEKEND_OPTIONS[0]);
  const [goal, setGoal] = useState<string>(GOAL_OPTIONS[0]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'קפה',
    'טיולים',
    'מוזיקה',
    'צילום',
  ]);
  const [bioVariant, setBioVariant] = useState(0);
  const [generatedBio, setGeneratedBio] = useState('');
  const [generatedIcebreaker, setGeneratedIcebreaker] = useState('');
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previewBio = useMemo(
    () =>
      generatedBio.trim() ||
      buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, bioVariant).bioHe,
    [generatedBio, cityHe, vibe, weekendPlan, goal, bioVariant],
  );
  const previewIce = useMemo(
    () =>
      generatedIcebreaker.trim() ||
      buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, bioVariant).icebreakerHe,
    [generatedIcebreaker, cityHe, vibe, weekendPlan, goal, bioVariant],
  );

  if (!open) return null;

  const toggleInterest = (tag: string) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 8),
    );
  };

  const applyMoodPack = (pack: (typeof CURATED_MOOD_PACKS)[number]) => {
    setGridPhotos(pack.photos);
    setSelectedInterests((prev) =>
      Array.from(new Set([...pack.interests, ...prev])).slice(0, 6),
    );
  };

  const promotePhotoToCover = (idx: number) => {
    if (idx <= 0) return;
    setGridPhotos((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(idx, 1);
      return [chosen, ...next];
    });
  };

  const handleUploadPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const next: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFileToDataUrl(file, 960);
        next.push(saveLocalPhoto(dataUrl));
      }
      setGridPhotos((prev) => [...next, ...prev].slice(0, 6));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleGenerateSmartProfile = async () => {
    setGenerating(true);
    const nextVariant = bioVariant + 1;
    setBioVariant(nextVariant);
    try {
      const res = await fetch('/api/broker/dating-quiz-bio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instagramHandle: instagramHandle.trim().replace(/^@+/, ''),
          vibe,
          weekendPlan,
          goal,
          cityHe,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          bioHe?: string;
          icebreakerHe?: string;
          suggestedInterests?: string[];
        };
        if (data.bioHe) setGeneratedBio(data.bioHe);
        else setGeneratedBio(buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, nextVariant).bioHe);
        if (data.icebreakerHe) setGeneratedIcebreaker(data.icebreakerHe);
        else setGeneratedIcebreaker(buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, nextVariant).icebreakerHe);
        if (Array.isArray(data.suggestedInterests) && data.suggestedInterests.length > 0) {
          setSelectedInterests(data.suggestedInterests.slice(0, 6));
        }
      } else {
        const local = buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, nextVariant);
        setGeneratedBio(local.bioHe);
        setGeneratedIcebreaker(local.icebreakerHe);
      }
    } catch {
      const local = buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, nextVariant);
      setGeneratedBio(local.bioHe);
      setGeneratedIcebreaker(local.icebreakerHe);
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmApply = () => {
    const cleanHandle = instagramHandle.trim().replace(/^@+/, '');
    onApply({
      instagramHandle: cleanHandle,
      showInstagramGrid,
      hideHandleUntilMatch,
      gridPhotos,
      bioHe: previewBio,
      icebreakerHe: previewIce,
      suggestedInterests: selectedInterests,
    });
    onClose();
  };

  const cleanPreviewHandle = instagramHandle.trim().replace(/^@+/, '');

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[85dvh] sm:max-h-[80dvh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0d1e19] border border-rose-200 dark:border-rose-500/30 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-l from-fuchsia-600 via-rose-500 to-amber-500 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center">
              <Instagram className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">בניית פרופיל היכרויות עם אינסטגרם</h2>
              <p className="text-xs text-white/90">
                בחרו גריד תמונות, תמונה ראשית, בקרת פרטיות מלאה ותצוגה מקדימה חיה
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Builder Controls */}
          <div className="lg:col-span-7 space-y-4">
            {/* 1. Instagram Handle + Privacy Controls */}
            <div className="space-y-2.5">
              <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100">
                1. שם משתמש באינסטגרם ושליטה בפרטיות
              </label>
              <div className="relative">
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">
                  @
                </span>
                <input
                  type="text"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="your_instagram"
                  className="w-full pr-8 pl-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowInstagramGrid((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    showInstagramGrid
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {showInstagramGrid ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showInstagramGrid ? 'הגריד מוצג בפרופיל' : 'הגריד מוסתר'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHideHandleUntilMatch((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    hideHandleUntilMatch
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {hideHandleUntilMatch ? 'ה-@ נחשף רק לאחר התאמה' : 'ה-@ גלוי לכולם'}
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Photo Grid + Curated Mood Packs */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1c352c]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  2. גריד התמונות ({gridPhotos.length}/6) · לחץ על תמונה לקביעת ראשית ★
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handleUploadPhotos(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-100"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'מעלה...' : 'העלה מהגלריה'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500">ערכות מוכנות:</span>
                {CURATED_MOOD_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => applyMoodPack(pack)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600"
                  >
                    {pack.labelHe}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {gridPhotos.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    onClick={() => promotePhotoToCover(idx)}
                    title={idx === 0 ? 'תמונה ראשית' : 'לחץ כדי להפוך לתמונה ראשית'}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 bg-slate-900 cursor-pointer transition-all ${
                      idx === 0
                        ? 'border-amber-400 ring-2 ring-amber-300/60'
                        : 'border-slate-200 dark:border-slate-700 hover:border-rose-400'
                    }`}
                  >
                    <img
                      src={resolveLocalImageSrc(src)}
                      alt={`תמונת גריד ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black inline-flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        ראשית
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGridPhotos((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      aria-label="הסר תמונה"
                      className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {gridPhotos.length < 6 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-slate-400 hover:border-rose-400 hover:text-rose-500 transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    <span className="text-[10px] font-bold mt-0.5">הוסף</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Lifestyle Quiz + Bio Generator */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1c352c]">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                3. שאלון וייב והתאמה קצר
              </div>

              <div className="flex flex-wrap gap-1.5">
                {VIBE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setVibe(opt)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                      vibe === opt
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {WEEKEND_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setWeekendPlan(opt)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                      weekendPlan === opt
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {GOAL_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGoal(opt)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                      goal === opt
                        ? 'bg-[#0f5e43] text-white'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleGenerateSmartProfile()}
                  disabled={generating}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-gradient-to-l from-fuchsia-600 via-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold shadow-md disabled:opacity-60"
                >
                  <Wand2 className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
                  <span>{generating ? 'מנסח ביו אישי...' : 'נסח ביו ומשפט פתיחה חכמים'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = bioVariant + 1;
                    setBioVariant(next);
                    const local = buildLocalBioVariant(cityHe, vibe, weekendPlan, goal, next);
                    setGeneratedBio(local.bioHe);
                    setGeneratedIcebreaker(local.icebreakerHe);
                  }}
                  className="px-3 py-2.5 rounded-2xl bg-slate-100 dark:bg-[#132922] hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1"
                  title="החלף ניסוח"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>וריאציה</span>
                </button>
              </div>
            </div>

            {/* 4. Suggested Interests + Editable Text */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1c352c]">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>4. תחומי עניין מוצעים</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...selectedInterests, ...SMART_INTEREST_POOL])).map((tag) => {
                  const active = selectedInterests.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors ${
                        active
                          ? 'bg-[#0f5e43] text-white'
                          : 'bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 rounded-2xl bg-[#f6f4ee] dark:bg-[#132922] p-3">
                <textarea
                  rows={2}
                  value={generatedBio || previewBio}
                  onChange={(e) => setGeneratedBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white resize-none"
                  aria-label="טקסט ביו"
                />
                <input
                  type="text"
                  value={generatedIcebreaker || previewIce}
                  onChange={(e) => setGeneratedIcebreaker(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  aria-label="משפט פתיחה"
                />
              </div>
            </div>
          </div>

          {/* LIVE CARD PREVIEW */}
          <div className="lg:col-span-5 flex flex-col gap-2">
            <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-between">
              <span>תצוגה מקדימה חיה של הכרטיס שלך</span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                94% התאמה צפויה
              </span>
            </div>

            <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-[#1c352c] bg-white dark:bg-[#071310] shadow-lg flex-1 flex flex-col">
              <div className="relative h-56 sm:h-64 bg-slate-900">
                {gridPhotos[0] ? (
                  <img
                    src={resolveLocalImageSrc(gridPhotos[0])}
                    alt="תמונה ראשית"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                    בחר תמונה לגריד
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <div className="absolute bottom-3 right-3 left-3 text-white space-y-0.5">
                  <div className="text-lg font-extrabold flex items-center gap-1.5">
                    <span>{displayName}, {age}</span>
                  </div>
                  <div className="text-xs text-white/85 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{cityHe}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0f5e43] dark:text-emerald-400">{goal}</span>
                  {cleanPreviewHandle && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      <Instagram className="w-3 h-3" />
                      {hideHandleUntilMatch ? 'נחשף בהתאמה 🔒' : `@${cleanPreviewHandle}`}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {previewBio}
                </p>

                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
                  <span className="font-bold">שובר קרח: </span>
                  {previewIce}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedInterests.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {showInstagramGrid && gridPhotos.length > 1 && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {gridPhotos.slice(0, 6).map((src, i) => (
                      <div key={`prev-${i}`} className="aspect-square rounded-lg overflow-hidden bg-slate-900">
                        <img
                          src={resolveLocalImageSrc(src)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0a1915] border-t border-slate-200 dark:border-[#1c352c] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            ביטול
          </button>
          <button
            type="button"
            onClick={handleConfirmApply}
            className="px-5 py-2.5 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs font-extrabold shadow-sm"
          >
            החל ושמור על פרופיל ההיכרויות שלי
          </button>
        </div>
      </div>
    </div>
  );
}
