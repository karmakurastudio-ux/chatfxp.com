import React, { useEffect } from 'react';
import {
  Briefcase,
  Calendar,
  Flame,
  Handshake,
  Mail,
  Newspaper,
  Plane,
  Radio,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { SubsiteId } from '../types/portal';
import type { DailyUtilitySectionId } from '../types/portalSuite';

interface PortalMegaMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectSubsite: (subsite: SubsiteId) => void;
  onOpenHoroscope: () => void;
  onOpenTradition: () => void;
  onOpenMysticTools: () => void;
  onOpenUtilities: (section: DailyUtilitySectionId) => void;
  onOpenTopic: (tag: string) => void;
  onOpenVideoHub: () => void;
  onOpenGamesHub: () => void;
  onOpenSitemap: () => void;
  onNotify: (msg: string) => void;
}

interface MenuLinkItem {
  labelHe: string;
  badgeHe?: string;
  action: () => void;
}

export const PortalMegaMenuDrawer: React.FC<PortalMegaMenuDrawerProps> = ({
  open,
  onClose,
  onSelectSubsite,
  onOpenHoroscope,
  onOpenTradition,
  onOpenMysticTools,
  onOpenUtilities,
  onOpenTopic,
  onOpenVideoHub,
  onOpenGamesHub,
  onOpenSitemap,
  onNotify,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  const verticalsCol: MenuLinkItem[] = [
    { labelHe: 'חדשות ומבזקים', badgeHe: 'חי', action: () => runAndClose(() => onSelectSubsite('news')) },
    { labelHe: 'שידורי LIVE ורילס', action: () => runAndClose(onOpenVideoHub) },
    { labelHe: 'טכנולוגיה, AI ודיגיטל', action: () => runAndClose(() => onSelectSubsite('sector51')) },
    { labelHe: 'כסף, כלכלה ונדל״ן', action: () => runAndClose(() => onSelectSubsite('marketplace')) },
    { labelHe: 'אוכל, מתכונים ומסעדות', action: () => runAndClose(() => onSelectSubsite('mekusharim')) },
    { labelHe: 'תרבות, בידור וטלוויזיה', action: () => runAndClose(() => onSelectSubsite('stage')) },
    { labelHe: 'טיולים, חופשות ושותפים', action: () => runAndClose(() => onSelectSubsite('partners')) },
    { labelHe: 'משפט, צרכנות ושאלות', action: () => runAndClose(() => onSelectSubsite('ask')) },
    { labelHe: 'הורות, משפחה והריון', action: () => runAndClose(() => onSelectSubsite('babylee')) },
    { labelHe: 'עיצוב הבית וטיפים', action: () => runAndClose(() => onSelectSubsite('tips')) },
    { labelHe: 'אופנה, לייפסטייל ודילים', action: () => runAndClose(() => onOpenUtilities('deals')) },
    { labelHe: 'פורומים, קהילות ודיונים', action: () => runAndClose(() => onSelectSubsite('forum')) },
  ];

  const utilitiesCol: MenuLinkItem[] = [
    { labelHe: 'הורוסקופ יומי ושנתי', badgeHe: '12 מזלות', action: () => runAndClose(onOpenHoroscope) },
    { labelHe: 'סידור, תהילים, עומר ומצפן', badgeHe: 'תפילה', action: () => runAndClose(onOpenTradition) },
    { labelHe: 'טארוט יומי ומחשבון גימטריה', badgeHe: 'מיסטיקה', action: () => runAndClose(onOpenMysticTools) },
    { labelHe: 'זמני כניסת שבת וזמני היום', action: () => runAndClose(onOpenTradition) },
    { labelHe: 'לוח שנה עברי לועזי', action: () => runAndClose(() => onOpenUtilities('calendar')) },
    { labelHe: 'לוח חופשות שנתי', action: () => runAndClose(() => onOpenUtilities('vacations')) },
    { labelHe: 'מד עומס בנתב״ג', badgeHe: 'נתב״ג', action: () => runAndClose(() => onOpenUtilities('airport')) },
    { labelHe: 'ברכות, תפילות ותפילת הדרך', action: () => runAndClose(onOpenTradition) },
    { labelHe: 'פירוש שמות וגימטריה', action: () => runAndClose(onOpenMysticTools) },
    { labelHe: 'מצעד המוזיקה והיטליסט', action: () => runAndClose(() => onOpenUtilities('charts')) },
    { labelHe: 'לוח שידורים ואירועים', action: () => runAndClose(() => onOpenUtilities('schedule')) },
    { labelHe: 'אינדקס מחלות ותרופות (א׳–ת׳)', action: () => runAndClose(() => onOpenUtilities('health')) },
  ];

  const partnersCol: MenuLinkItem[] = [
    { labelHe: 'לוח דרושים ועבודה לנוער והייטק', badgeHe: 'חם', action: () => runAndClose(() => onSelectSubsite('jobs')) },
    { labelHe: 'סקטור 51 · חומרה KSP & Ivory', action: () => runAndClose(() => onSelectSubsite('sector51')) },
    { labelHe: 'מקושרים · קופונים ועסקים מקומיים', action: () => runAndClose(() => onSelectSubsite('mekusharim')) },
    { labelHe: 'קהילת הגאווה ואירועים', action: () => runAndClose(() => onSelectSubsite('proud')) },
    { labelHe: 'חיי לילה ומועדונים בישראל', action: () => runAndClose(() => onSelectSubsite('nightlife')) },
    { labelHe: 'זירת משחקים וטריוויה יומית', action: () => runAndClose(onOpenGamesHub) },
    { labelHe: 'סיכומים לבגרות (סקולסאקס)', action: () => runAndClose(() => onSelectSubsite('schoolsux')) },
    { labelHe: 'שליש · היכרויות למגזר הדתי', action: () => runAndClose(() => onSelectSubsite('shlish')) },
  ];

  const hotTopics = ['הייטק ו-AI', 'נדל״ן ודיור', 'תל אביב', 'גיוס וצבא', 'דילים', 'זוגיות', 'מוזיקה'];

  return (
    <div
      id="portal-mega-menu-drawer"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="תפריט ניווט ראשי — כל המדורים והשירותים"
      className="fixed inset-x-0 top-[48px] bottom-0 z-50 flex flex-col"
    >
      {/* Translucent backdrop preserving jungle nature wallpaper visibility */}
      <button
        type="button"
        aria-label="סגור תפריט הכל"
        onClick={onClose}
        className="absolute inset-0 bg-emerald-950/28 dark:bg-black/48 backdrop-blur-[3px]"
      />

      {/* Full-Width Frosted Blurred Mega-Menu Surface */}
      <div className="relative z-10 w-full max-h-[calc(100dvh-56px)] overflow-y-auto milk-glass-drawer border-b border-white/80 dark:border-emerald-200/20 shadow-[0_24px_64px_rgba(4,24,16,0.34)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
          {/* Top Bar inside Drawer (Consolidates removed outer-bar shortcuts: מבזקים, הורוסקופ, חשוב לדעת) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200/70 dark:border-emerald-900/60">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                מדריך הפורטל · chatfxp.com
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                כל המדורים, הכלים השימושיים ומתחמי הקהילה במקום אחד
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => runAndClose(() => onSelectSubsite('news'))}
                className="h-8 px-2.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>מבזקים</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(onOpenHoroscope)}
                className="h-8 px-2.5 rounded-xl bg-purple-500/12 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>הורוסקופ</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenUtilities('shabbat'))}
                className="h-8 px-2.5 rounded-xl bg-sky-500/12 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>חשוב לדעת</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="סגור תפריט"
                className="min-w-[36px] min-h-[36px] rounded-xl bg-white/70 dark:bg-[#112821]/80 border border-slate-200/80 dark:border-emerald-800/60 text-slate-700 dark:text-slate-200 hover:bg-rose-500 hover:text-white hover:border-rose-500 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3 Highlighted Section Columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-7">
            {/* Column 1: מדורים */}
            <section aria-label="מדורים">
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-emerald-700 text-white dark:bg-emerald-600/90 flex items-center justify-between">
                <h2 className="text-xs font-extrabold tracking-wide inline-flex items-center gap-1.5">
                  <Newspaper className="w-3.5 h-3.5" />
                  <span>מדורים</span>
                </h2>
                <span className="text-[10.5px] text-emerald-100 font-mono">12</span>
              </div>
              <ul className="grid grid-cols-2 md:grid-cols-1 xl:grid-cols-2 gap-x-3 gap-y-1">
                {verticalsCol.map((item) => (
                  <li key={item.labelHe}>
                    <button
                      type="button"
                      onClick={item.action}
                      className="w-full py-1.5 px-2.5 rounded-xl text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white/75 dark:hover:bg-emerald-950/60 hover:text-[#0f5e43] dark:hover:text-emerald-300 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">{item.labelHe}</span>
                      {item.badgeHe && (
                        <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                          {item.badgeHe}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Column 2: חשוב לדעת */}
            <section aria-label="חשוב לדעת">
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-sky-700 text-white dark:bg-sky-600/90 flex items-center justify-between">
                <h2 className="text-xs font-extrabold tracking-wide inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>חשוב לדעת</span>
                </h2>
                <span className="text-[10.5px] text-sky-100 font-mono">12</span>
              </div>
              <ul className="grid grid-cols-2 md:grid-cols-1 xl:grid-cols-2 gap-x-3 gap-y-1">
                {utilitiesCol.map((item) => (
                  <li key={item.labelHe}>
                    <button
                      type="button"
                      onClick={item.action}
                      className="w-full py-1.5 px-2.5 rounded-xl text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white/75 dark:hover:bg-sky-950/50 hover:text-sky-700 dark:hover:text-sky-300 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">{item.labelHe}</span>
                      {item.badgeHe && (
                        <span className="text-[10px] font-bold text-sky-600 dark:text-sky-300 shrink-0">
                          {item.badgeHe}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Column 3: שיתופי פעולה + נושאים חמים */}
            <section aria-label="שיתופי פעולה">
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-amber-600 text-white dark:bg-amber-600/90 flex items-center justify-between">
                <h2 className="text-xs font-extrabold tracking-wide inline-flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5" />
                  <span>שיתופי פעולה ודרושים</span>
                </h2>
                <Briefcase className="w-3.5 h-3.5 text-amber-100" />
              </div>
              <ul className="space-y-1">
                {partnersCol.map((item) => (
                  <li key={item.labelHe}>
                    <button
                      type="button"
                      onClick={item.action}
                      className="w-full py-1.5 px-2.5 rounded-xl text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white/75 dark:hover:bg-amber-950/40 hover:text-amber-800 dark:hover:text-amber-300 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">{item.labelHe}</span>
                      {item.badgeHe && (
                        <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          {item.badgeHe}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>

              {/* Dynamic Topic Entity Hub Quick Links */}
              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-emerald-900/50">
                <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                  <Tag className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400" />
                  <span>נושאים חמים במעקב</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {hotTopics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => runAndClose(() => onOpenTopic(topic))}
                      className="px-2.5 py-1 rounded-lg bg-white/75 dark:bg-[#10251e]/85 border border-slate-200/80 dark:border-emerald-800/50 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
                    >
                      #{topic}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Thin Ecosystem Footer Row inside Mega-Menu (Cross-network right | Social icons left) */}
          <div className="mt-5 pt-3.5 border-t border-slate-200/80 dark:border-emerald-900/60 flex flex-wrap items-center justify-between gap-3">
            {/* RTL Start (Right): Cross-network ecosystem links */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => runAndClose(onOpenHoroscope)}
                className="inline-flex items-center gap-1 hover:text-purple-700 dark:hover:text-purple-300"
              >
                <Sparkles className="w-3 h-3" />
                <span>אסטרולוגיה</span>
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenUtilities('airport'))}
                className="inline-flex items-center gap-1 hover:text-sky-700 dark:hover:text-sky-300"
              >
                <Plane className="w-3 h-3" />
                <span>נתב״ג חי</span>
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenUtilities('charts'))}
                className="inline-flex items-center gap-1 hover:text-amber-700 dark:hover:text-amber-300"
              >
                <Flame className="w-3 h-3" />
                <span>היטליסט שבועי</span>
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <button
                type="button"
                onClick={() => runAndClose(() => onSelectSubsite('news'))}
                className="inline-flex items-center gap-1 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Radio className="w-3 h-3" />
                <span>RSS מבזקים</span>
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <button
                type="button"
                onClick={() => runAndClose(onOpenSitemap)}
                className="hover:text-[#0f5e43] dark:hover:text-emerald-300"
              >
                מפת האתר
              </button>
            </div>

            {/* RTL End (Left): Social Icons (X, Facebook, Instagram, TikTok, Email) */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'x', label: 'X (טוויטר)', glyph: '𝕏' },
                  { id: 'fb', label: 'פייסבוק', glyph: 'f' },
                  { id: 'ig', label: 'אינסטגרם', glyph: 'IG' },
                  { id: 'tt', label: 'טיקטוק', glyph: '♪' },
                ] as const
              ).map((soc) => (
                <button
                  key={soc.id}
                  type="button"
                  aria-label={`${soc.label} · chatfxp`}
                  title={`${soc.label} · @chatfxp`}
                  onClick={() => {
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText('https://chatfxp.com').catch(() => {});
                    }
                    onNotify(`קישור עמוד ${soc.label} של chatfxp הועתק לשיתוף`);
                  }}
                  className="w-8 h-8 rounded-xl bg-white/80 dark:bg-[#10251e]/85 border border-slate-200/80 dark:border-emerald-800/50 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-[#0f5e43] hover:text-white hover:border-[#0f5e43] inline-flex items-center justify-center transition-colors"
                >
                  {soc.glyph}
                </button>
              ))}
              <a
                href="mailto:editorial@chatfxp.com?subject=%D7%A4%D7%A0%D7%99%D7%99%D7%94%20%D7%9C%D7%9E%D7%A2%D7%A8%D7%9B%D7%AA%20chatfxp"
                aria-label="יצירת קשר במייל"
                title="editorial@chatfxp.com"
                className="w-8 h-8 rounded-xl bg-white/80 dark:bg-[#10251e]/85 border border-slate-200/80 dark:border-emerald-800/50 text-slate-700 dark:text-slate-200 hover:bg-[#0f5e43] hover:text-white hover:border-[#0f5e43] inline-flex items-center justify-center transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
