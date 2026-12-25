import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  MapPin,
  Plane,
  School,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  ADMIN_CASE_STUDY_BELONGING,
  type UserBelongingProfile,
  type UserPrimaryGoal,
} from '../data/siteManifest';
import type { SubsiteId } from '../types/portal';
import { useLocationContext } from '../contexts/LocationContext';
import { GlobalLocationPicker } from './GlobalLocationPicker';

interface QuickSetupWizardModalProps {
  open: boolean;
  initialBelonging: UserBelongingProfile | null;
  detectedCity: string;
  simpleMode: boolean;
  onClose: () => void;
  onSaveBelonging: (
    profile: UserBelongingProfile,
    options: { enableSimpleMode: boolean; navigateTo?: SubsiteId; publishTravelPost?: boolean },
  ) => void;
}

const GOAL_OPTIONS: ReadonlyArray<{
  id: UserPrimaryGoal;
  labelHe: string;
  descHe: string;
}> = [
  {
    id: 'travel-partners',
    labelHe: 'שותפים לטיול ועבודה אונליין',
    descHe: 'מציאת שותפים לחו״ל, נוודות דיגיטלית, תקציב חודשי ומסלולים',
  },
  {
    id: 'school-alumni',
    labelHe: 'חברים מהתיכון והאוניברסיטה',
    descHe: 'שמירה על קשר עם בוגרי בית הספר, האוניברסיטה והמחזור',
  },
  {
    id: 'discussions',
    labelHe: 'פורומים, שאלות וטיפים',
    descHe: 'דיונים יומיים, המלצות, ייעוץ קהילתי וסקרים',
  },
  {
    id: 'marketplace',
    labelHe: 'יד שנייה, נדל״ן ודילים',
    descHe: 'קנייה ומכירה מקומית לפי העיר שלך',
  },
  {
    id: 'jobs',
    labelHe: 'עבודה, דרושים וקריירה',
    descHe: 'משרות מרחוק, הייטק, צעירים ו-Wanted',
  },
  {
    id: 'dating',
    labelHe: 'היכרויות וחברים קרובים',
    descHe: 'התאמה לפי עיר, גיל ותחומי עניין',
  },
];

const HIGH_SCHOOL_SUGGESTIONS = [
  'תיכון בן גוריון · פתח תקווה',
  'תיכון אחד העם · פתח תקווה',
  'תיכון בליך · רמת גן',
  'הגימנסיה העברית הרצליה · ת״א',
  'בית הספר הריאלי העברי · חיפה',
  'תיכון ליד״ה · ירושלים',
];

const UNIVERSITY_SUGGESTIONS = [
  'אוניברסיטת תל אביב (TAU)',
  'הטכניון · חיפה',
  'האוניברסיטה העברית · ירושלים',
  'אוניברסיטת בן-גוריון בנגב',
  'אוניברסיטת בר-אילן',
  'אוניברסיטת רייכמן (הרצליה)',
];

export function QuickSetupWizardModal({
  open,
  initialBelonging,
  detectedCity,
  simpleMode,
  onClose,
  onSaveBelonging,
}: QuickSetupWizardModalProps) {
  const { gpsBusy, selectLocationPreset, upgradeToBrowserGps } = useLocationContext();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [city, setCity] = useState(initialBelonging?.city || detectedCity || '');
  const [highSchool, setHighSchool] = useState(initialBelonging?.highSchool || '');
  const [university, setUniversity] = useState(initialBelonging?.university || '');
  const [primaryGoal, setPrimaryGoal] = useState<UserPrimaryGoal>(
    initialBelonging?.primaryGoal || 'travel-partners',
  );
  const [travelDestinations, setTravelDestinations] = useState(
    initialBelonging?.travelDestinations || '',
  );
  const [travelTimeframe, setTravelTimeframe] = useState(initialBelonging?.travelTimeframe || '');
  const [monthlyBudgetUsd, setMonthlyBudgetUsd] = useState<number>(
    initialBelonging?.monthlyBudgetUsd || 1000,
  );
  const [workStyle, setWorkStyle] = useState(
    initialBelonging?.workStyle || 'עבודה אונליין מרחוק',
  );
  const [enableSimpleMode, setEnableSimpleMode] = useState<boolean>(simpleMode || true);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setStep(1);
      setCity(initialBelonging?.city || detectedCity || '');
      setHighSchool(initialBelonging?.highSchool || '');
      setUniversity(initialBelonging?.university || '');
      setPrimaryGoal(initialBelonging?.primaryGoal || 'travel-partners');
      setTravelDestinations(initialBelonging?.travelDestinations || '');
      setTravelTimeframe(initialBelonging?.travelTimeframe || '');
      setMonthlyBudgetUsd(initialBelonging?.monthlyBudgetUsd || 1000);
      setWorkStyle(initialBelonging?.workStyle || 'עבודה אונליין מרחוק');
      setEnableSimpleMode(simpleMode);
    }
    wasOpenRef.current = open;
  }, [open, initialBelonging, detectedCity, simpleMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const loadAdminCaseStudy = () => {
    setCity(ADMIN_CASE_STUDY_BELONGING.city);
    setHighSchool(ADMIN_CASE_STUDY_BELONGING.highSchool);
    setUniversity(ADMIN_CASE_STUDY_BELONGING.university);
    setPrimaryGoal(ADMIN_CASE_STUDY_BELONGING.primaryGoal);
    setTravelDestinations(ADMIN_CASE_STUDY_BELONGING.travelDestinations);
    setTravelTimeframe(ADMIN_CASE_STUDY_BELONGING.travelTimeframe);
    setMonthlyBudgetUsd(ADMIN_CASE_STUDY_BELONGING.monthlyBudgetUsd);
    setWorkStyle(ADMIN_CASE_STUDY_BELONGING.workStyle);
    setEnableSimpleMode(true);
    setStep(3);
  };

  const buildProfile = (): UserBelongingProfile => ({
    city: city.trim() || detectedCity || 'תל אביב-יפו',
    highSchool: highSchool.trim(),
    university: university.trim(),
    primaryGoal,
    travelDestinations: travelDestinations.trim(),
    travelTimeframe: travelTimeframe.trim(),
    monthlyBudgetUsd: Math.max(0, Number(monthlyBudgetUsd) || 0),
    workStyle: workStyle.trim(),
    completedAt: Date.now(),
  });

  const finishSetup = (navigateTo?: SubsiteId, publishTravelPost = false) => {
    onSaveBelonging(buildProfile(), {
      enableSimpleMode,
      navigateTo,
      publishTravelPost,
    });
    onClose();
  };

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-setup-title"
      className="fixed inset-0 z-[160] bg-slate-950/40 flex items-center justify-center p-3 sm:p-4 overflow-hidden"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] max-h-[86dvh] bg-white dark:bg-[#0b1f19] border border-[#d5e2d2] dark:border-emerald-800/50 rounded-3xl shadow-[0_24px_70px_rgba(2,12,9,0.42)] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e4ece2] dark:border-emerald-900/45 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="quick-setup-title"
              className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white"
            >
              הגדרה מהירה — סדר אישי ב-chatfxp
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              שלב {step} מתוך 3 · נתאים לך את העיר, התיכון, האוניברסיטה והמטרה שלך
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור הגדרה מהירה"
            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress Strip */}
        <div className="grid grid-cols-3 border-b border-slate-100 dark:border-slate-800 text-xs">
          {(
            [
              { n: 1 as const, label: '1. שייכות (עיר ולימודים)' },
              { n: 2 as const, label: '2. מה מחפשים עכשיו' },
              { n: 3 as const, label: '3. המפה האישית שלך' },
            ] as const
          ).map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n)}
              className={`py-2.5 px-2 font-medium border-b-2 transition-colors truncate ${
                step === s.n
                  ? 'border-[#0f5e43] dark:border-emerald-400 text-[#0f5e43] dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* 1-Click Admin Case Study Preset */}
          <div className="p-3.5 rounded-xl bg-[#f4f7f2] dark:bg-[#0f2920] border border-[#dce6d8] dark:border-emerald-900/45 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                מקרה בוחן מוכן
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                פתח תקווה · תיכון בן גוריון · אוניברסיטת תל אביב · סין עד ינואר ← וייטנאם · עבודה אונליין ($1,000/חודש)
              </div>
            </div>
            <button
              type="button"
              onClick={loadAdminCaseStudy}
              className="h-8 px-3 rounded-lg bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>טען והדגם מסלול</span>
            </button>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  עיר, יישוב או יעד בעולם
                </label>
                <GlobalLocationPicker
                  value={city}
                  gpsBusy={gpsBusy}
                  onRequestGps={() => {
                    void upgradeToBrowserGps().then((resolved) => {
                      if (resolved) setCity(resolved.displayLabel || resolved.city);
                    });
                  }}
                  onChange={(nextCity, preset) => {
                    setCity(nextCity);
                    if (preset) selectLocationPreset(preset);
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  בית ספר תיכון (כדי למצוא חברים מהמחזור)
                </label>
                <div className="relative">
                  <School className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={highSchool}
                    onChange={(e) => setHighSchool(e.target.value)}
                    placeholder="למשל: תיכון בן גוריון · פתח תקווה"
                    className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {HIGH_SCHOOL_SUGGESTIONS.slice(0, 4).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setHighSchool(s)}
                      className="px-2 py-1 rounded-md text-[11px] bg-[#edf3eb] dark:bg-[#112c24] text-slate-700 dark:text-slate-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  אוניברסיטה / מכללה (אופציונלי)
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="למשל: אוניברסיטת תל אביב (TAU)"
                    className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#0f261e] border border-[#d5e2d2] dark:border-emerald-900/50 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {UNIVERSITY_SUGGESTIONS.slice(0, 4).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUniversity(u)}
                      className="px-2 py-1 rounded-md text-[11px] bg-[#edf3eb] dark:bg-[#112c24] text-slate-700 dark:text-slate-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  מה הכי חשוב לך למצוא בפורטל כרגע?
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GOAL_OPTIONS.map((g) => {
                    const active = primaryGoal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setPrimaryGoal(g.id)}
                        className={`p-3 rounded-xl border text-right transition-colors ${
                          active
                            ? 'border-[#0f5e43] dark:border-emerald-400 bg-emerald-50/75 dark:bg-emerald-950/35 text-slate-900 dark:text-white'
                            : 'border-[#d5e2d2] dark:border-emerald-900/45 hover:border-emerald-400/60 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{g.labelHe}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {g.descHe}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {primaryGoal === 'travel-partners' && (
                <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-3">
                  <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Plane className="w-3.5 h-3.5" />
                    פרטי טיול / נוודות דיגיטלית
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                        יעדים ומסלול
                      </label>
                      <input
                        type="text"
                        value={travelDestinations}
                        onChange={(e) => setTravelDestinations(e.target.value)}
                        placeholder="סין (עד ינואר) ← וייטנאם"
                        className="w-full h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                        תקציב חודשי (בדולר $)
                      </label>
                      <div className="relative">
                        <Wallet className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="number"
                          min={200}
                          max={20000}
                          value={monthlyBudgetUsd}
                          onChange={(e) => setMonthlyBudgetUsd(Number(e.target.value) || 0)}
                          className="w-full h-9 pr-8 pl-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                      סגנון עבודה / טיול
                    </label>
                    <input
                      type="text"
                      value={workStyle}
                      onChange={(e) => setWorkStyle(e.target.value)}
                      placeholder="עבודה אונליין מרחוק (נוודות דיגיטלית)"
                      className="w-full h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                ככה הפורטל מסתדר עבורך אוטומטית — בלי לחפש בין 19 לשוניות:
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {/* Belonging Card 1: Travel Partners */}
                {(travelDestinations || primaryGoal === 'travel-partners') && (
                  <div className="p-3.5 bg-white dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span>1. שותפים לטיול · מסלול ותקציב מוכן</span>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 mt-1">
                        {travelDestinations || 'סין עד ינואר ← וייטנאם'} · {workStyle || 'עבודה אונליין'} ·{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          ${monthlyBudgetUsd.toLocaleString('en-US')}/חודש
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => finishSetup('partners', true)}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      פרסם מודעת שותפים מוכנה
                    </button>
                  </div>
                )}

                {/* Belonging Card 2: School & University */}
                {(highSchool || university) && (
                  <div className="p-3.5 bg-white dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                        <span>2. חבר׳ה · תיכון ואוניברסיטה</span>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 mt-1">
                        {[highSchool, university].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => finishSetup('hevre', false)}
                      className="h-8 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      מצא חברים מהמחזור
                    </button>
                  </div>
                )}

                {/* Belonging Card 3: Local City */}
                <div className="p-3.5 bg-white dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0f5e43] dark:text-emerald-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>3. קהילה מקומית ומיקום פעיל</span>
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-200 mt-1">
                      העיר <strong>{city}</strong> מוגדרת כברירת מחדל לפוסטים, מרקטפלייס, אירועים ומזג אוויר.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => finishSetup('forum', false)}
                    className="h-8 px-3 rounded-lg bg-[#edf3eb] dark:bg-[#112c24] hover:bg-emerald-100/80 dark:hover:bg-[#173a2f] text-slate-900 dark:text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    לפורום המקומי
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f261e] border border-[#d5e2d2] dark:border-emerald-900/45 cursor-pointer">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    הפעל מצב תצוגה פשוט
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    מציג רק 6 מרחבים רלוונטיים + כפתורים ברורים לפתיחת פוסט, ניהול פוסטים ועריכת פרופיל
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={enableSimpleMode}
                  onChange={(e) => setEnableSimpleMode(e.target.checked)}
                  className="w-4 h-4 accent-[#0f5e43] shrink-0"
                />
              </label>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 border-t border-[#e4ece2] dark:border-emerald-900/45 flex items-center justify-between gap-2 bg-[#f4f7f2]/80 dark:bg-[#081913]/80">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="h-9 px-3.5 rounded-xl border border-[#d5e2d2] dark:border-emerald-800/50 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#112c24] inline-flex items-center gap-1 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
              <span>הקודם</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              ביטול
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="h-9 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <span>המשך</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finishSetup(primaryGoal === 'travel-partners' ? 'partners' : primaryGoal === 'school-alumni' ? 'hevre' : undefined, false)}
              className="h-9 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>שמור והחל על הפורטל</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function BelongingBadgeSummary({
  belonging,
  onOpenSetup,
}: {
  belonging: UserBelongingProfile;
  onOpenSetup: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpenSetup}
      className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-[#0f5e43] dark:hover:text-emerald-400 transition-colors"
    >
      <UserCheck className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
      <span className="truncate">
        {[belonging.city, belonging.highSchool, belonging.university].filter(Boolean).join(' · ')}
      </span>
    </button>
  );
}
