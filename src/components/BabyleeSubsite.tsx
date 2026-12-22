import { useMemo, useState } from 'react';
import {
  Baby,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ISRAEL_CITIES, type BabyleeProfile } from '../types/portal';
import { distanceBetweenCitiesKm } from '../utils/formatters';
import { ResilientMedia } from './PortalLogo';

interface BabyleeSubsiteProps {
  profiles: BabyleeProfile[];
  currentUid: string | null;
  detectedCity: string;
  likedUids: Set<string>;
  matchedUids: Set<string>;
  onLikeProfile: (target: { uid: string; displayName: string }) => Promise<void>;
  onStartDirectChat: (target: { uid: string; displayName: string }) => Promise<void>;
  onOpenProfileStudio: () => void;
  onRequireLogin: () => void;
}

const MODELS = ['הכל', '50/50 שוויוני', 'משמורת מדורגת', 'מגורים קרובים', 'הורות עם זוג'] as const;
const REGIONS = ['כל הארץ', 'תל אביב והמרכז', 'ירושלים', 'חיפה והצפון', 'באר שבע והדרום'] as const;

const COPARENTING_CHECKLIST = [
  {
    title: '1. הסכם הורות משפטי ומגשר מוסמך',
    detail: 'הגדרת משמורת, חלוקת הוצאות, חגים וחינוך מראש בשקיפות מלאה ובליווי עו"ד משפחה.',
  },
  {
    title: '2. תיאום ערכים ואזור מגורים',
    detail: 'קרבה גיאוגרפית בין הבתים חוסכת לילד נסיעות ומאפשרת שגרה יציבה סביב גן ובית ספר.',
  },
  {
    title: '3. תקשורת ותמיכה משפחתית',
    detail: 'היכרות מוקדמת בין המשפחות המורחבות והגדרת ערוץ קבלת החלטות רגוע בשגרה ובחירום.',
  },
] as const;

export function BabyleeSubsite({
  profiles,
  currentUid,
  detectedCity,
  likedUids,
  matchedUids,
  onLikeProfile,
  onStartDirectChat,
  onOpenProfileStudio,
  onRequireLogin,
}: BabyleeSubsiteProps) {
  const [modelFilter, setModelFilter] = useState<string>('הכל');
  const [regionFilter, setRegionFilter] = useState<string>('כל הארץ');
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const visibleProfiles = useMemo(() => {
    return profiles
      .filter((p) => {
        if (modelFilter !== 'הכל' && p.model !== modelFilter) return false;
        if (regionFilter !== 'כל הארץ') {
          const cityMeta = ISRAEL_CITIES.find((c) => c.name === p.city);
          if (cityMeta?.region !== regionFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const distA = distanceBetweenCitiesKm(detectedCity, a.city) ?? 999;
        const distB = distanceBetweenCitiesKm(detectedCity, b.city) ?? 999;
        return distA - distB;
      });
  }, [profiles, modelFilter, regionFilter, detectedCity]);

  return (
    <div className="space-y-5">
      {/* Subsite Hero Header */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
              הורות משותפת ושותפות למשפחה
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              בייבילי — קהילת הורות משותפת בישראל
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              חיבור רציני ושקוף בין נשים, גברים וזוגות המעוניינים בהורות משותפת לפי מודל משמורת, חזון חינוכי, מוכנות כלכלית וקרבת מגורים ל-{detectedCity}.
            </p>
          </div>

          <button
            type="button"
            onClick={currentUid ? onOpenProfileStudio : onRequireLogin}
            className="px-4 py-2.5 rounded-xl text-sm font-medium bg-teal-600 hover:bg-teal-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {currentUid ? 'פרסם פרופיל הורות' : 'הצטרף עם Google'}
          </button>
        </div>

        {/* Collapsible Co-parenting Planning Checklist */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>מדריך תיאום ציפיות והסכם הורות משותפת</span>
            {guideOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {guideOpen && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {COPARENTING_CHECKLIST.map((item) => (
                <div
                  key={item.title}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1"
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-x-auto no-scrollbar max-w-full">
          {MODELS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModelFilter(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                modelFilter === m
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="text-slate-500 dark:text-slate-400" htmlFor="babylee-region">
            אזור:
          </label>
          <select
            id="babylee-region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Co-Parenting Profiles Grid */}
      {visibleProfiles.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            לא נמצאו פרופילים התואמים למודל ההורות או האזור שנבחר
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            נסה להרחיב את הסינון ל-"הכל" כדי לראות שותפים נוספים ברחבי הארץ.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleProfiles.map((profile) => {
            const dist = distanceBetweenCitiesKm(detectedCity, profile.city);
            const isLiked = likedUids.has(profile.uid);
            const isMatched = matchedUids.has(profile.uid);

            return (
              <article
                key={profile.uid}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <ResilientMedia
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end p-4">
                      <div className="text-white space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-lg font-semibold leading-tight">
                            {profile.displayName}, {profile.age}
                          </h3>
                          {profile.verified && (
                            <BadgeCheck className="w-4 h-4 text-teal-300 shrink-0" aria-label="פרופיל מאומת" />
                          )}
                        </div>
                        <div className="text-xs text-white/90 flex items-center gap-1.5 flex-wrap">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{profile.city}</span>
                          {dist !== null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {dist === 0 ? 'באותה עיר' : `${dist} ק"מ`}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{profile.roleLabel}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1">
                        <Baby className="w-3.5 h-3.5" />
                        {profile.model}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5" />
                        {profile.timeline}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {profile.bio}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">עיסוק ויציבות</span>
                        <span className="text-slate-800 dark:text-slate-200 font-medium">
                          {profile.occupation}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">מגורים והסדר</span>
                        <span className="text-slate-800 dark:text-slate-200 font-medium">
                          {profile.livingArrangement}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                      ערכי הורות: {profile.parentingValues.join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyUid === profile.uid}
                    onClick={async () => {
                      if (!currentUid) {
                        onRequireLogin();
                        return;
                      }
                      setBusyUid(profile.uid);
                      try {
                        await onLikeProfile({ uid: profile.uid, displayName: profile.displayName });
                      } finally {
                        setBusyUid(null);
                      }
                    }}
                    className={`flex-1 h-10 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isMatched
                        ? 'bg-emerald-600 text-white'
                        : isLiked
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-700 dark:hover:text-teal-300'
                    }`}
                  >
                    {isMatched ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        עניין הדדי
                      </>
                    ) : isLiked ? (
                      <>
                        <HeartHandshake className="w-4 h-4" />
                        נשלחה בקשת היכרות
                      </>
                    ) : (
                      <>
                        <HeartHandshake className="w-4 h-4" />
                        מעוניין/ת להיכרות
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUid) {
                        onRequireLogin();
                        return;
                      }
                      void onStartDirectChat({ uid: profile.uid, displayName: profile.displayName });
                    }}
                    className="h-10 px-3.5 rounded-xl text-xs font-medium bg-teal-600 hover:bg-teal-700 text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    שיחת היכרות
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
