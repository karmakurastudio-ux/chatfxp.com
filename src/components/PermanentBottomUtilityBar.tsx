import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  BellOff,
  Contrast,
  Eye,
  FileText,
  Link2,
  Map as MapIcon,
  PauseCircle,
  RotateCcw,
  Rss,
  ShieldCheck,
  Trash2,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SUBSITES, type SubsiteId } from '../types/portal';
import type { AccessibilityPrefs, DailyUtilitySectionId, HoroscopeSignId } from '../types/portalSuite';
import { HOROSCOPE_SIGNS } from '../services/horoscopeData';

const A11Y_STORAGE_KEY = 'chatfxp-a11y-prefs-v1';

const DEFAULT_A11Y: AccessibilityPrefs = {
  fontScale: 'normal',
  highContrast: false,
  monochrome: false,
  highlightLinks: false,
  pauseAnimations: false,
  pausePrayerPulse: false,
  readableFont: false,
  narrationEnabled: false,
};

function loadA11yPrefs(): AccessibilityPrefs {
  if (typeof window === 'undefined') return DEFAULT_A11Y;
  try {
    const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
    if (!raw) return DEFAULT_A11Y;
    return { ...DEFAULT_A11Y, ...(JSON.parse(raw) as Partial<AccessibilityPrefs>) };
  } catch {
    return DEFAULT_A11Y;
  }
}

interface PermanentBottomUtilityBarProps {
  externalSitemapOpen: boolean;
  onCloseExternalSitemap: () => void;
  onOpenSubsite: (subsite: SubsiteId) => void;
  onOpenHoroscope: (sign?: HoroscopeSignId) => void;
  onOpenUtilities: (section: DailyUtilitySectionId) => void;
  onOpenTopic: (tag: string) => void;
  onOpenPrivacyAndDeleteProfile: () => void;
  onNotify: (msg: string) => void;
  prayerAlertsEnabled?: boolean;
  onTogglePrayerAlerts?: () => void;
  liveRefreshPaused?: boolean;
  onToggleLiveRefreshPaused?: () => void;
}

export const PermanentBottomUtilityBar: React.FC<PermanentBottomUtilityBarProps> = ({
  externalSitemapOpen,
  onCloseExternalSitemap,
  onOpenSubsite,
  onOpenHoroscope,
  onOpenUtilities,
  onOpenTopic,
  onOpenPrivacyAndDeleteProfile,
  onNotify,
  prayerAlertsEnabled,
  onTogglePrayerAlerts,
  liveRefreshPaused,
  onToggleLiveRefreshPaused,
}) => {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(loadA11yPrefs);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<null | 'about' | 'accessibility' | 'gdpr' | 'dmca' | 'privacy'>(null);
  const [sitemapOpen, setSitemapOpen] = useState(false);

  const isSitemapVisible = sitemapOpen || externalSitemapOpen;

  // Sync accessibility modes onto <html> element and localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('a11y-font-lg', prefs.fontScale === 'lg');
    root.classList.toggle('a11y-font-xl', prefs.fontScale === 'xl');
    root.classList.toggle('a11y-high-contrast', prefs.highContrast);
    root.classList.toggle('a11y-monochrome', prefs.monochrome);
    root.classList.toggle('a11y-highlight-links', prefs.highlightLinks);
    root.classList.toggle('a11y-pause-motion', prefs.pauseAnimations);
    root.classList.toggle('a11y-pause-prayer-pulse', prefs.pausePrayerPulse);
    root.classList.toggle('a11y-readable-font', prefs.readableFont);
    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const handleToggleNarration = () => {
    const next = !prefs.narrationEnabled;
    setPrefs((p) => ({ ...p, narrationEnabled: next }));
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('הדפדפן אינו תומך בהקראה קולית אוטומטית');
      return;
    }
    window.speechSynthesis.cancel();
    if (next) {
      const heading =
        document.querySelector('main h1, main h2')?.textContent?.trim() ||
        'ברוכים הבאים לפורטל chatfxp בעברית';
      const utterance = new SpeechSynthesisUtterance(`הקראה קולית הופעלה. ${heading}`);
      utterance.lang = 'he-IL';
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
      onNotify('הקראה קולית (TTS) הופעלה בעברית');
    } else {
      onNotify('הקראה קולית כובתה');
    }
  };

  const handleResetA11y = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPrefs(DEFAULT_A11Y);
    onNotify('הגדרות הנגישות אופסו לברירת המחדל');
  };

  const closeSitemap = () => {
    setSitemapOpen(false);
    onCloseExternalSitemap();
  };

  const activeA11yCount =
    (prefs.fontScale !== 'normal' ? 1 : 0) +
    (prefs.highContrast ? 1 : 0) +
    (prefs.monochrome ? 1 : 0) +
    (prefs.highlightLinks ? 1 : 0) +
    (prefs.pauseAnimations ? 1 : 0) +
    (prefs.pausePrayerPulse ? 1 : 0) +
    (prefs.readableFont ? 1 : 0) +
    (prefs.narrationEnabled ? 1 : 0);

  return (
    <>
      {/* PERMANENT (NON-FLOATING) BOTTOM UTILITY BAR IN NORMAL DOCUMENT FLOW */}
      <footer
        dir="rtl"
        role="contentinfo"
        aria-label="סרגל נגישות, פרטיות, תנאים ומפת אתר"
        className="mt-8 rounded-2xl bg-white/92 dark:bg-[#091914]/92 backdrop-blur-xl border border-[#dce3d7] dark:border-[#1c362d] px-4 py-4 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Right: Accessibility, Vision & Narration Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setA11yOpen((v) => !v)}
              aria-expanded={a11yOpen}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                a11yOpen || activeA11yCount > 0
                  ? 'bg-sky-700 text-white shadow-xs'
                  : 'bg-[#eff4f8] dark:bg-[#10272d] text-sky-900 dark:text-sky-200 hover:bg-sky-700 hover:text-white'
              }`}
            >
              <Accessibility className="w-4 h-4 shrink-0" />
              <span>נגיש בקליק</span>
              {activeA11yCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-mono">
                  {activeA11yCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setPrefs((p) => ({
                  ...p,
                  fontScale: p.fontScale === 'normal' ? 'lg' : p.fontScale === 'lg' ? 'xl' : 'normal',
                }))
              }
              className="min-h-[36px] px-2.5 rounded-xl bg-slate-100/90 dark:bg-[#112620] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-[#18352c] text-xs font-semibold inline-flex items-center gap-1.5"
              title="הגדלת טקסט וראייה"
            >
              <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>ראייה ({prefs.fontScale === 'normal' ? '100%' : prefs.fontScale === 'lg' ? '112%' : '125%'})</span>
            </button>

            <button
              type="button"
              onClick={handleToggleNarration}
              aria-pressed={prefs.narrationEnabled}
              className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                prefs.narrationEnabled
                  ? 'bg-[#0f5e43] text-white'
                  : 'bg-slate-100/90 dark:bg-[#112620] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-[#18352c]'
              }`}
            >
              {prefs.narrationEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{prefs.narrationEnabled ? 'הקראה פעילה' : 'הקראה קולית'}</span>
            </button>
          </div>

          {/* Left: Legal, GDPR, DMCA, Privacy, Delete Profile, HTML Sitemap */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setLegalModal('about')}
              className="hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
            >
              אודות
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('accessibility')}
              className="hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
            >
              הסדרי נגישות
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
            >
              מדיניות פרטיות
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('gdpr')}
              className="hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
            >
              GDPR / תנאי שימוש
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('dmca')}
              className="hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
            >
              DMCA וזכויות יוצרים
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <button
              type="button"
              onClick={onOpenPrivacyAndDeleteProfile}
              className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 hover:underline"
            >
              <Trash2 className="w-3 h-3" />
              <span>מחיקת פרופיל</span>
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <button
              type="button"
              onClick={() => setSitemapOpen(true)}
              className="inline-flex items-center gap-1 text-[#0f5e43] dark:text-emerald-300 font-bold hover:underline"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>מפת האתר (HTML)</span>
            </button>
          </div>
        </div>

        {/* Inline Expandable Accessibility Menu ("נגיש בקליק") — Zero Floating Obstruction */}
        {a11yOpen && (
          <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-emerald-900/60">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Accessibility className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>תפריט נגישות מתקדם (תקן ישראלי ת״י 5568 / WCAG 2.1 AA)</span>
              </div>
              <button
                type="button"
                onClick={handleResetA11y}
                className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300 hover:text-rose-600 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>איפוס הגדרות</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <button
                type="button"
                onClick={() =>
                  setPrefs((p) => ({
                    ...p,
                    fontScale: p.fontScale === 'normal' ? 'lg' : p.fontScale === 'lg' ? 'xl' : 'normal',
                  }))
                }
                aria-pressed={prefs.fontScale !== 'normal'}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.fontScale !== 'normal'
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <Type className="w-4 h-4 shrink-0" />
                <span>גודל גופן ({prefs.fontScale === 'normal' ? 'רגיל' : prefs.fontScale === 'lg' ? 'גדול' : 'ענק'})</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
                aria-pressed={prefs.highContrast}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.highContrast
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <Contrast className="w-4 h-4 shrink-0" />
                <span>ניגודיות גבוהה</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, monochrome: !p.monochrome }))}
                aria-pressed={prefs.monochrome}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.monochrome
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>מונוכרום (שחור-לבן)</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, highlightLinks: !p.highlightLinks }))}
                aria-pressed={prefs.highlightLinks}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.highlightLinks
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <Link2 className="w-4 h-4 shrink-0" />
                <span>הדגשת קישורים</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, pauseAnimations: !p.pauseAnimations }))}
                aria-pressed={prefs.pauseAnimations}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.pauseAnimations
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <PauseCircle className="w-4 h-4 shrink-0" />
                <span>עצירת אנימציות</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, readableFont: !p.readableFont }))}
                aria-pressed={prefs.readableFont}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.readableFont
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>גופן קריא אחיד</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, pausePrayerPulse: !p.pausePrayerPulse }))}
                aria-pressed={prefs.pausePrayerPulse}
                className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                  prefs.pausePrayerPulse
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                }`}
              >
                <PauseCircle className="w-4 h-4 shrink-0" />
                <span>עצירת הבהוב תפילה</span>
              </button>

              {onTogglePrayerAlerts && (
                <button
                  type="button"
                  onClick={onTogglePrayerAlerts}
                  aria-pressed={prayerAlertsEnabled === false}
                  className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                    prayerAlertsEnabled === false
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <BellOff className="w-4 h-4 shrink-0" />
                  <span>{prayerAlertsEnabled === false ? 'התראות תפילה כבויות' : 'השתקת התראות תפילה'}</span>
                </button>
              )}

              {onToggleLiveRefreshPaused && (
                <button
                  type="button"
                  onClick={onToggleLiveRefreshPaused}
                  aria-pressed={Boolean(liveRefreshPaused)}
                  className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center gap-2 transition-colors ${
                    liveRefreshPaused
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white/80 dark:bg-[#0e221b] border-slate-200 dark:border-emerald-900/60 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <PauseCircle className="w-4 h-4 shrink-0" />
                  <span>{liveRefreshPaused ? 'רענון אוטומטי מושהה' : 'עצירת רענון אוטומטי'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom Copyright, Open-Meteo Attribution & RSS Endpoints Line */}
        <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-emerald-900/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            © {new Date().getFullYear()} chatfxp.com · פורטל קהילות ישראלי עצמאי (אינו קשור לאתר FXP) · מזג אוויר:{' '}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Open-Meteo (CC BY 4.0)
            </a>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
              <Rss className="w-3 h-3 text-orange-500" />
              <span>RSS לפי קטגוריה:</span>
            </span>
            {(
              [
                { slug: 'news', label: 'חדשות' },
                { slug: 'tech', label: 'טכנולוגיה' },
                { slug: 'economy', label: 'כלכלה' },
                { slug: 'entertainment', label: 'בידור' },
                { slug: 'lifestyle', label: 'לייפסטייל' },
              ] as const
            ).map((feed) => (
              <a
                key={feed.slug}
                href={`/api/rss/${feed.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0f5e43] dark:hover:text-emerald-300 underline-offset-2 hover:underline"
              >
                {feed.label}
              </a>
            ))}
          </div>
        </div>
      </footer>

      {/* LEGAL / ACCESSIBILITY / GDPR / DMCA MODAL */}
      {legalModal && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-3xl milk-glass-drawer border border-white/80 dark:border-emerald-200/20 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0f5e43] dark:text-emerald-400" />
                <span>
                  {legalModal === 'about'
                    ? 'אודות — chatfxp.com'
                    : legalModal === 'accessibility'
                    ? 'הצהרת והסדרי נגישות — chatfxp.com'
                    : legalModal === 'privacy'
                    ? 'מדיניות פרטיות (תיקון 13 לחוק הגנת הפרטיות)'
                    : legalModal === 'gdpr'
                    ? 'תנאי שימוש וכללי קהילה — chatfxp.com'
                    : 'DMCA, זכויות יוצרים ודיווח על הפרה'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="סגור"
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#112821] flex items-center justify-center text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 space-y-2.5 max-h-[60dvh] overflow-y-auto pl-1">
              {legalModal === 'about' && (
                <>
                  <p>
                    <strong>chatfxp.com</strong> הוא פורטל קהילות ישראלי עצמאי בעברית המאגד פורומים,
                    צ׳אט חי, לוח יד שנייה, שאלות וייעוץ, חיי לילה, במה ליצירה וכלים יומיים.
                  </p>
                  <p className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 p-3 text-amber-950 dark:text-amber-100 font-semibold">
                    הבהרת עצמאות: אתר chatfxp.com הוא מיזם עצמאי לחלוטין ואינו קשור, משויך, ממומן או
                    פועל מטעם אתר FXP או כל מותג או פורטל קהילות אחר.
                  </p>
                  <p>
                    לפניות הנהלה, הצעות שיתוף פעולה או בקשות הסרה ניתן ליצור קשר במייל{' '}
                    <strong>contact@chatfxp.com</strong>.
                  </p>
                </>
              )}
              {legalModal === 'accessibility' && (
                <>
                  <p>
                    פורטל chatfxp.com פועל להנגשת האתר בהתאם לתקן הישראלי ת״י 5568 והנחיות WCAG 2.0/2.1
                    ברמה AA. מעבר לסרגל הנגישות, האתר כולל תמיכה מובנית בניווט מקלדת, ציוני דרך סמנטיים
                    (ARIA landmarks), תמיכת RTL מלאה, הגדלת גופן, ניגודיות גבוהה, עצירת אנימציות והקראה
                    קולית בעברית.
                  </p>
                  <p>
                    תאריך עדכון הצהרת הנגישות: <strong>24.12.2026</strong>. נתקלתם בבעיית נגישות?
                    פנו לרכז הנגישות במייל <strong>accessibility@chatfxp.com</strong> ונטפל בכך בהקדם.
                  </p>
                </>
              )}
              {legalModal === 'privacy' && (
                <>
                  <p>
                    בהתאם ל<strong>תיקון 13 לחוק הגנת הפרטיות</strong> (תשמ״א-1981) ולעקרונות GDPR, אנו
                    אוספים אך ורק מידע הנחוץ לתפעול החשבון, הפרופיל, ההודעות והעדפות האישיות שלך. איננו
                    מוכרים נתונים אישיים לצדדים שלישיים.
                  </p>
                  <p>
                    <strong>הגנה מוגברת על נתוני היכרויות:</strong> מתחמי ההיכרויות מיועדים לבגירים 18+
                    בלבד, ופרופילי ההיכרויות חסומים מאינדוקס במנועי חיפוש (noindex).
                  </p>
                  <p>
                    <strong>דיוור שיווקי (סעיף 30א לחוק התקשורת):</strong> הודעות שיווקיות או ניוזלטרים
                    יישלחו אך ורק לאחר הסכמה מפורשת מראש, וניתן לבטל את ההסכמה בכל עת. באפשרותך לעיין
                    במידע, לתקן אותו, לייצא אותו או למחוק את החשבון לצמיתות בכל עת.
                  </p>
                </>
              )}
              {legalModal === 'gdpr' && (
                <>
                  <p>
                    <strong>תוכן גולשים וניהול קהילה:</strong> המשתמשים אחראים באופן בלעדי לתוכן, תגובות
                    וקישורים שהם מפרסמים. הפורטל מפעיל כלי דיווח, חסימת משתמשים, הגבלות קצב למניעת ספאם
                    ופיקוח קהילתי, ורשאי להסיר תוכן פוגעני או מפר לפי בקשת הסרה (Notice &amp; Takedown).
                  </p>
                  <p>
                    <strong>לוח יד שנייה ודרושים:</strong> הפורטל משמש זירת פרסום בלבד ואינו צד לעסקאות,
                    תשלומים או התקשרויות בין משתמשים.
                  </p>
                  <p>
                    <strong>מתחמי היכרויות (18+):</strong> השימוש במתחמי ההיכרויות מותר אך ורק למשתמשים
                    בגיל 18 ומעלה.
                  </p>
                </>
              )}
              {legalModal === 'dmca' && (
                <>
                  <p>
                    פורטל chatfxp מכבד זכויות יוצרים ומתבסס על תוכן מקורי, קישורי RSS פתוחים לכתבות
                    המקור ותרומות גולשים. לבקשת הסרה מיידית (Notice &amp; Takedown) לפי DMCA / חוק
                    זכות יוצרים הישראלי, פנו אל <strong>dmca@chatfxp.com</strong> בצירוף קישור מדויק.
                  </p>
                </>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              {legalModal === 'privacy' && (
                <button
                  type="button"
                  onClick={() => {
                    setLegalModal(null);
                    onOpenPrivacyAndDeleteProfile();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                >
                  לניהול ומחיקת פרופיל
                </button>
              )}
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-xl bg-[#0f5e43] text-white text-xs font-bold"
              >
                הבנתי, סגור
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUTO-GENERATED HTML SITEMAP MODAL ("מפת האתר") */}
      {isSitemapVisible && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="מפת האתר המלאה"
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl max-h-[84dvh] overflow-y-auto rounded-3xl milk-glass-drawer border border-white/80 dark:border-emerald-200/20 p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-emerald-900/50 pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                  <MapIcon className="w-5 h-5 text-[#0f5e43] dark:text-emerald-400" />
                  <span>מפת האתר האוטומטית · chatfxp.com</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  אינדקס חי של כלל 19 מתחמי הקהילה, 12 המזלות, הכלים השימושיים, נושאי התוכן וערוצי ה-RSS
                </p>
              </div>
              <button
                type="button"
                onClick={closeSitemap}
                aria-label="סגור מפת אתר"
                className="w-9 h-9 rounded-xl bg-white/80 dark:bg-[#10251e] border border-slate-200 dark:border-emerald-800 flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Subsites */}
              <div>
                <h3 className="text-xs font-extrabold text-[#0f5e43] dark:text-emerald-400 mb-2">
                  מתחמי הקהילה ({SUBSITES.length})
                </h3>
                <ul className="space-y-1 text-xs">
                  {SUBSITES.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSubsite(s.id);
                          closeSitemap();
                        }}
                        className="text-right text-slate-700 dark:text-slate-200 hover:text-[#0f5e43] dark:hover:text-emerald-300 hover:underline"
                      >
                        <span className="font-semibold">{s.shortLabelHe}</span>
                        {s.titleHe && s.titleHe !== s.shortLabelHe && (
                          <span className="text-slate-400 dark:text-emerald-200/50 text-[11px]"> — {s.titleHe}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Horoscope 12 Signs */}
              <div>
                <h3 className="text-xs font-extrabold text-purple-700 dark:text-purple-300 mb-2">
                  הורוסקופ וזודיאק (12 מזלות)
                </h3>
                <ul className="grid grid-cols-2 gap-1 text-xs mb-4">
                  {HOROSCOPE_SIGNS.map((sign) => (
                    <li key={sign.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenHoroscope(sign.id);
                          closeSitemap();
                        }}
                        className="text-right text-slate-700 dark:text-slate-200 hover:text-purple-700 dark:hover:text-purple-300 hover:underline"
                      >
                        {sign.symbol} מזל {sign.nameHe}
                      </button>
                    </li>
                  ))}
                </ul>

                <h3 className="text-xs font-extrabold text-amber-700 dark:text-amber-300 mb-2">
                  נושאים מרכזיים (Entity Hubs)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {['הייטק ו-AI', 'נדל״ן ודיור', 'תל אביב', 'גיוס וצבא', 'דילים', 'זוגיות', 'מוזיקה', 'טיולים'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        onOpenTopic(tag);
                        closeSitemap();
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-[#10251e] text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0f5e43]"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Daily Utilities & RSS */}
              <div>
                <h3 className="text-xs font-extrabold text-sky-700 dark:text-sky-300 mb-2">
                  חשוב לדעת · שירותים יומיים
                </h3>
                <ul className="space-y-1 text-xs mb-4">
                  {(
                    [
                      ['shabbat', 'זמני כניסת שבת וזמני היום'],
                      ['calendar', 'לוח שנה עברי לועזי'],
                      ['vacations', 'לוח חופשות שנתי'],
                      ['airport', 'מד עומס בנתב״ג'],
                      ['names', 'פירוש שמות לתינוקות'],
                      ['blessings', 'ברכות ותפילות'],
                      ['deals', 'השוואת מחירים וסיילים'],
                      ['health', 'אינדקס מחלות ותרופות'],
                      ['charts', 'מצעד שבועי · היטליסט'],
                      ['schedule', 'לוח שידורים ואירועים'],
                    ] as [DailyUtilitySectionId, string][]
                  ).map(([id, label]) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenUtilities(id);
                          closeSitemap();
                        }}
                        className="text-right text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-300 hover:underline"
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>

                <h3 className="text-xs font-extrabold text-orange-700 dark:text-orange-300 mb-2">
                  ערוצי XML RSS ו-SEO
                </h3>
                <ul className="space-y-1 text-xs font-mono">
                  <li><a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:underline">/sitemap.xml</a></li>
                  <li><a href="/rss.xml" target="_blank" rel="noopener noreferrer" className="hover:underline">/rss.xml</a></li>
                  <li><a href="/api/rss/news" target="_blank" rel="noopener noreferrer" className="hover:underline">/api/rss/news</a></li>
                  <li><a href="/api/rss/tech" target="_blank" rel="noopener noreferrer" className="hover:underline">/api/rss/tech</a></li>
                  <li><a href="/api/rss/economy" target="_blank" rel="noopener noreferrer" className="hover:underline">/api/rss/economy</a></li>
                  <li><a href="/api/horoscope" target="_blank" rel="noopener noreferrer" className="hover:underline">/api/horoscope (JSON)</a></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
