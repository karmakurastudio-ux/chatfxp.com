import React, { useState } from 'react';
import { ExternalLink, ShieldAlert, X } from 'lucide-react';
import {
  PORTAL_LANGUAGES,
  type AuthTranslationDict,
  type PortalLanguageId,
} from '../../i18n/portalI18n';

export type AuthLegalTopic =
  | 'about'
  | 'privacy'
  | 'terms'
  | 'help'
  | 'cookies'
  | 'dmca'
  | 'accessibility'
  | 'sitemap'
  | null;

const FIREBASE_AUTH_DOMAINS_URL =
  'https://console.firebase.google.com/project/rosy-bonbon-bvc14/authentication/settings';

interface AuthFooterLegalProps {
  lang: PortalLanguageId;
  dir: 'rtl' | 'ltr';
  t: AuthTranslationDict;
  onChangeLang: (lang: PortalLanguageId) => void;
  onSelectMode?: (mode: 'signin' | 'signup' | 'otp') => void;
  onGoogleLogin?: () => void;
}

export const AuthFooterLegal: React.FC<AuthFooterLegalProps> = ({
  lang,
  dir,
  t,
  onChangeLang,
}) => {
  const [legalTopic, setLegalTopic] = useState<AuthLegalTopic>(null);

  const openLegal = (topic: AuthLegalTopic) => {
    setLegalTopic(topic);
  };

  const modalTitle =
    legalTopic === 'about'
      ? 'אודות — chatfxp.com'
      : legalTopic === 'terms'
      ? t.legalTermsTitle
      : legalTopic === 'privacy'
        ? t.legalPrivacyTitle
        : legalTopic === 'help'
          ? t.legalHelpTitle
          : legalTopic === 'cookies'
            ? t.legalCookiesTitle
            : legalTopic === 'dmca'
              ? t.legalDmcaTitle
              : legalTopic === 'accessibility'
                ? 'הסדרי נגישות (תקן ישראלי ת״י 5568 / WCAG 2.1 AA)'
                : legalTopic === 'sitemap'
                  ? 'מפת האתר (HTML) · chatfxp.com'
                  : '';

  return (
    <>
      <footer
        dir={dir}
        className="bg-white border-t border-[#e5ede7] px-6 sm:px-10 py-5 text-[12px] text-slate-500"
      >
        <div className="max-w-5xl mx-auto space-y-2.5">
          {/* 6-Language Switcher Row (Persists to localStorage + Syncs document.lang & dir) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5" role="group" aria-label="Language switcher">
            {PORTAL_LANGUAGES.map((item) => {
              const active = lang === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  lang={item.htmlLang}
                  aria-pressed={active}
                  onClick={() => onChangeLang(item.id)}
                  className={`hover:underline transition-colors ${
                    active ? 'font-extrabold text-[#0f5e43] underline underline-offset-4' : 'text-slate-600'
                  }`}
                >
                  {item.nativeLabel}
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#edf2ee]" />

          {/* Clean Public Legal & Info Footer Links Only */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <button type="button" onClick={() => openLegal('about')} className="hover:underline hover:text-[#0f5e43]">
              אודות
            </button>
            <button type="button" onClick={() => openLegal('terms')} className="hover:underline hover:text-[#0f5e43]">
              {t.footerTerms}
            </button>
            <button type="button" onClick={() => openLegal('privacy')} className="hover:underline hover:text-[#0f5e43]">
              {t.footerPrivacy}
            </button>
            <button type="button" onClick={() => openLegal('accessibility')} className="hover:underline hover:text-[#0f5e43]">
              הסדרי נגישות
            </button>
            <button type="button" onClick={() => openLegal('dmca')} className="hover:underline hover:text-[#0f5e43]">
              {t.footerDmca}
            </button>
            <button type="button" onClick={() => openLegal('cookies')} className="hover:underline hover:text-[#0f5e43]">
              {t.footerCookies}
            </button>
            <button type="button" onClick={() => openLegal('sitemap')} className="hover:underline hover:text-[#0f5e43]">
              מפת האתר (HTML)
            </button>
            <button type="button" onClick={() => openLegal('help')} className="hover:underline hover:text-[#0f5e43]">
              {t.footerHelpDomain}
            </button>
          </div>

          <div className="pt-1.5 border-t border-[#edf2ee] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>chatfxp.com © {new Date().getFullYear()} · קהילה ישראלית עצמאית (אינה קשורה לאתר FXP)</span>
            <span>מקורות מידע חיצוניים: RSS חדשות · Open-Meteo (CC BY 4.0) · Frankfurter FX · תוכן רוחני והשראה למידע כללי בלבד</span>
          </div>
        </div>
      </footer>

      {/* Dedicated Legal / Help / Cookie / DMCA Drawer Modal */}
      {legalTopic && (
        <div
          dir={dir}
          role="dialog"
          aria-modal="true"
          aria-label={modalTitle}
          onClick={() => setLegalTopic(null)}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#dce8e0] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#0f5e43] text-white flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold">{modalTitle}</h2>
              <button
                type="button"
                onClick={() => setLegalTopic(null)}
                aria-label={t.closeLabel}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 text-sm text-slate-700 leading-relaxed space-y-3 max-h-[70dvh] overflow-y-auto">
              {legalTopic === 'about' && (
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <p>
                    <strong>chatfxp.com</strong> הוא פורטל קהילות ישראלי עצמאי בעברית לפורומים, צ׳אט חי, לוח יד שנייה, שאלות וייעוץ וחדשות מקומיות.
                  </p>
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 font-semibold">
                    הבהרת עצמאות: chatfxp.com הוא מיזם עצמאי לחלוטין ואינו קשור, ממומן או משויך לאתר FXP או למותגים אחרים.
                  </p>
                </div>
              )}

              {legalTopic === 'terms' && (
                <>
                  <p>{t.legalTermsBody}</p>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{t.legalAiDisclaimer}</span>
                  </div>
                </>
              )}

              {legalTopic === 'privacy' && (
                <div className="space-y-2.5">
                  <p>{t.legalPrivacyBody}</p>
                  <p className="text-xs text-slate-500 rounded-xl bg-slate-50 border border-slate-200 p-3">
                    בהתאם לתיקון 13 לחוק הגנת הפרטיות, ניהול נתונים, ייצוא מידע ומחיקת חשבון זמינים באופן מאובטח לאחר התחברות תחת הגדרות משתמש → חשבון ואבטחה. פרופילי היכרויות (18+) מוגנים ואינם מאונדקסים במנועי חיפוש.
                  </p>
                </div>
              )}

              {legalTopic === 'help' && (
                <div className="space-y-3 text-xs sm:text-sm">
                  <p>{t.legalHelpBody}</p>
                  <a
                    href={FIREBASE_AUTH_DOMAINS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-[#0f5e43] hover:underline"
                  >
                    <span>Firebase Authentication · Authorized Domains</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {legalTopic === 'cookies' && <p>{t.legalCookiesBody}</p>}

              {legalTopic === 'dmca' && <p>{t.legalDmcaBody}</p>}

              {legalTopic === 'accessibility' && (
                <div className="space-y-2 text-xs sm:text-sm">
                  <p>
                    אתר chatfxp.com פועל להנגשת כלל מתחמי הקהילה בהתאם לתקן הישראלי ת״י 5568 ולהנחיות WCAG 2.0/2.1 ברמה AA, כולל ניווט מקלדת מלא, תמיכת RTL, ניגודיות מותאמת והעדפות נגישות מובנות.
                  </p>
                  <p className="text-xs text-slate-500">
                    עודכן לאחרונה: 24.12.2026 · לפניות בנושא נגישות: accessibility@chatfxp.com
                  </p>
                </div>
              )}

              {legalTopic === 'sitemap' && (
                <div className="space-y-2 text-xs">
                  <p className="text-slate-600">
                    מתחמי chatfxp.com הזמינים לאחר התחברות לחשבון:
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 font-semibold text-[#0f5e43]">
                    <span>• ראשי ופיד קהילה</span>
                    <span>• חדשות ומבזקים</span>
                    <span>• פורומים ודיונים</span>
                    <span>• במה, שירה וספרות</span>
                    <span>• היכרויות, חברים ושליש</span>
                    <span>• לוח יד שנייה ודרושים</span>
                    <span>• חיי לילה, מוזיקה ורילס</span>
                    <span>• רוחניות, הורוסקופ וזמנים</span>
                    <span>• רדאר טיסות, חלל ו-EV</span>
                    <span>• שאלות, ייעוץ וסיכומים</span>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setLegalTopic(null)}
                  className="h-9 px-4 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold"
                >
                  {t.gotItBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
