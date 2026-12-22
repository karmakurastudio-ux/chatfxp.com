import { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Check,
  Music2,
  Play,
  SlidersHorizontal,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SUBSITES,
  type ChatRoom,
  type ContextMediaSetting,
  type SubsiteId,
} from '../types/portal';
import {
  makeRoomContextKey,
  makeSectionContextKey,
  parseZeroApiMediaUrl,
  requestDockPlayback,
} from '../utils/zeroApiMedia';

interface ContextMediaManagerPanelProps {
  currentUid: string;
  isGlobalAdmin: boolean;
  assignedSubsites: readonly string[];
  dbSettings: readonly ContextMediaSetting[];
  publicRooms: readonly ChatRoom[];
  initialSubsite?: SubsiteId;
  initialRoomId?: string | null;
  onSaved?: (msg: string) => void;
}

export function ContextMediaManagerPanel({
  currentUid,
  isGlobalAdmin,
  assignedSubsites,
  dbSettings,
  publicRooms,
  initialSubsite = 'forum',
  initialRoomId = null,
  onSaved,
}: ContextMediaManagerPanelProps) {
  const manageableSubsites = useMemo(() => {
    if (isGlobalAdmin) return SUBSITES;
    return SUBSITES.filter((s) => assignedSubsites.includes(s.id));
  }, [isGlobalAdmin, assignedSubsites]);

  const manageableRooms = useMemo(() => {
    const pub = publicRooms.filter((r) => r.isPublic);
    if (isGlobalAdmin) return pub;
    return pub.filter((r) => assignedSubsites.includes(r.topic) || assignedSubsites.includes('chat'));
  }, [publicRooms, isGlobalAdmin, assignedSubsites]);

  const [scopeType, setScopeType] = useState<'section' | 'room'>(
    initialRoomId && manageableRooms.some((r) => r.id === initialRoomId) ? 'room' : 'section',
  );
  const [selectedSubsite, setSelectedSubsite] = useState<SubsiteId>(
    manageableSubsites.some((s) => s.id === initialSubsite)
      ? initialSubsite
      : manageableSubsites[0]?.id || 'forum',
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    initialRoomId && manageableRooms.some((r) => r.id === initialRoomId)
      ? initialRoomId
      : manageableRooms[0]?.id || 'topic-general',
  );

  const selectedRoomObj = manageableRooms.find((r) => r.id === selectedRoomId);
  const activeContextKey =
    scopeType === 'section'
      ? makeSectionContextKey(selectedSubsite)
      : makeRoomContextKey(selectedRoomId);
  const existingSetting = dbSettings.find((s) => s.contextKey === activeContextKey);

  const [sourceUrl, setSourceUrl] = useState<string>(existingSetting?.sourceUrl || '');
  const [titleHe, setTitleHe] = useState<string>(existingSetting?.titleHe || '');
  const [subtitleHe, setSubtitleHe] = useState<string>(existingSetting?.subtitleHe || '');
  const [isActive, setIsActive] = useState<boolean>(existingSetting?.isActive ?? true);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  const syncFormForKey = (key: string) => {
    const found = dbSettings.find((s) => s.contextKey === key);
    setSourceUrl(found?.sourceUrl || '');
    setTitleHe(found?.titleHe || '');
    setSubtitleHe(found?.subtitleHe || '');
    setIsActive(found?.isActive ?? true);
    setFeedback('');
  };

  const parsedPreview = useMemo(
    () => parseZeroApiMediaUrl(sourceUrl, titleHe || undefined, subtitleHe || undefined),
    [sourceUrl, titleHe, subtitleHe],
  );

  const handleSave = async () => {
    if (!parsedPreview) {
      setFeedback('יש להדביק קישור תקין של Spotify (שיר/פלייליסט/אלבום/פודקאסט) או YouTube (וידאו/Shorts/לייב/פלייליסט).');
      return;
    }
    const cleanTitle = (titleHe.trim() || parsedPreview.titleHe).slice(0, 120);
    if (cleanTitle.length < 2) {
      setFeedback('יש להזין כותרת קצרה לתצוגה במיני-נגן.');
      return;
    }

    const owningSubsite =
      scopeType === 'section'
        ? selectedSubsite
        : selectedRoomObj?.topic || selectedSubsite || 'forum';

    setSaving(true);
    setFeedback('');
    try {
      await setDoc(doc(db, 'contextMedia', activeContextKey), {
        contextKey: activeContextKey,
        scopeType,
        targetId: scopeType === 'section' ? selectedSubsite : selectedRoomId,
        subsite: owningSubsite.slice(0, 32),
        provider: parsedPreview.provider,
        mediaKind: parsedPreview.mediaKind,
        sourceUrl: parsedPreview.sourceUrl.slice(0, 500),
        embedUrl: parsedPreview.embedUrl.slice(0, 500),
        titleHe: cleanTitle,
        subtitleHe: (subtitleHe.trim() || parsedPreview.subtitleHe).slice(0, 160),
        isActive,
        updatedBy: currentUid,
        updatedAt: serverTimestamp(),
      });
      const msg = 'המדיה לפי הקשר נשמרה ותיטען אוטומטית במיני-נגן.';
      setFeedback(msg);
      onSaved?.(msg);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `contextMedia/${activeContextKey}`);
      setFeedback('שגיאת הרשאה או שמירה — ודא שיש לך הרשאת ניהול למתחם זה.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contextKey: string) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'contextMedia', contextKey));
      if (contextKey === activeContextKey) {
        setSourceUrl('');
        setTitleHe('');
        setSubtitleHe('');
      }
      onSaved?.('הגדרת המדיה הוסרה וחזרה לברירת המחדל.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `contextMedia/${contextKey}`);
    } finally {
      setSaving(false);
    }
  };

  if (manageableSubsites.length === 0 && manageableRooms.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-400">
        ניהול מדיה לפי הקשר זמין למייסד, אדמין כללי ומנהלי תת-קהילות במתחמים המשויכים אליהם.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            מדיה לפי הקשר (Zero-API Spotify &amp; YouTube)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            הצמד פלייליסט Spotify או סרטון/שידור YouTube לכל מתחם או חדר צ׳אט — נטען מוכן ללחיצה אחת במיני-נגן.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
          <button
            type="button"
            onClick={() => {
              setScopeType('section');
              syncFormForKey(makeSectionContextKey(selectedSubsite));
            }}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              scopeType === 'section'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            מתחם בפורטל
          </button>
          <button
            type="button"
            onClick={() => {
              setScopeType('room');
              syncFormForKey(makeRoomContextKey(selectedRoomId));
            }}
            disabled={manageableRooms.length === 0}
            className={`px-3 py-1 rounded-md font-medium transition-colors disabled:opacity-40 ${
              scopeType === 'room'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            חדר צ׳אט
          </button>
        </div>
      </div>

      {/* Form Card */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scopeType === 'section' ? (
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">בחר מתחם</span>
              <select
                value={selectedSubsite}
                onChange={(e) => {
                  const next = e.target.value as SubsiteId;
                  setSelectedSubsite(next);
                  syncFormForKey(makeSectionContextKey(next));
                }}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {manageableSubsites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortLabelHe} ({s.titleHe})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">בחר חדר צ׳אט</span>
              <select
                value={selectedRoomId}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedRoomId(next);
                  syncFormForKey(makeRoomContextKey(next));
                }}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {manageableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.topic})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">כותרת בעברית למיני-נגן</span>
            <input
              type="text"
              value={titleHe}
              onChange={(e) => setTitleHe(e.target.value)}
              maxLength={120}
              placeholder="לדוגמה: פלייליסט קריאה רגוע לספרות"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            קישור Spotify או YouTube (ללא צורך במפתח API)
          </span>
          <input
            type="url"
            dir="ltr"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://open.spotify.com/playlist/... או https://www.youtube.com/watch?v=..."
            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">תיאור קצר (אופציונלי)</span>
            <input
              type="text"
              value={subtitleHe}
              onChange={(e) => setSubtitleHe(e.target.value)}
              maxLength={160}
              placeholder="לדוגמה: אווירת ערב רגועה לחדר ההיכרויות"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>פעיל ונטען אוטומטית בכניסה להקשר</span>
          </label>
        </div>

        {/* Live Zero-API Detection Preview */}
        {parsedPreview && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shrink-0">
                {parsedPreview.provider === 'youtube' ? (
                  <Youtube className="w-4 h-4" />
                ) : (
                  <Music2 className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {parsedPreview.titleHe}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  זוהה: {parsedPreview.kindLabelHe} · הטמעה מאובטחת
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => requestDockPlayback(parsedPreview, 'תצוגה מקדימה')}
              className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 whitespace-nowrap hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>בדוק בנגן</span>
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs text-slate-600 dark:text-slate-400">{feedback}</div>
          <button
            type="button"
            disabled={saving || !parsedPreview}
            onClick={() => void handleSave()}
            className="h-9 px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 hover:opacity-90 transition-opacity"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'שומר...' : 'שמור מדיה להקשר'}</span>
          </button>
        </div>
      </div>

      {/* Existing Configured Context Media List */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          הקשרים מוגדרים במסד הנתונים ({dbSettings.length})
        </div>
        {dbSettings.length === 0 ? (
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            עדיין לא נשמרו התאמות אישיות — כרגע פועלות ברירות המחדל החכמות של ספרות, היכרויות, קהילות ולוח.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {dbSettings.map((item) => {
              const canEditRow = isGlobalAdmin || assignedSubsites.includes(item.subsite);
              return (
                <div key={item.contextKey} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                      {item.provider === 'youtube' ? (
                        <Youtube className="w-3.5 h-3.5" />
                      ) : (
                        <Music2 className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.titleHe}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.scopeType === 'room' ? 'חדר' : 'מתחם'}: {item.targetId} · {item.provider} ·{' '}
                        {item.isActive ? 'פעיל' : 'מושהה'}
                      </div>
                    </div>
                  </div>

                  {canEditRow && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setScopeType(item.scopeType);
                          if (item.scopeType === 'section') {
                            setSelectedSubsite(item.targetId as SubsiteId);
                          } else {
                            setSelectedRoomId(item.targetId);
                          }
                          syncFormForKey(item.contextKey);
                        }}
                        className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        ערוך
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.contextKey)}
                        aria-label="הסר הגדרה"
                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Compact modal wrapper so Founder, Admin, or assigned Sub-Community Admins
 * can edit "מדיה לפי הקשר" directly from the floating mini-player dock or room header.
 */
export function ContextMediaQuickModal({
  open,
  onClose,
  ...props
}: ContextMediaManagerPanelProps & { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="מדיה לפי הקשר"
    >
      <div
        className="w-full max-w-2xl max-h-[86dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 sm:p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            הגדרת מדיה לפי הקשר
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון מדיה לפי הקשר"
            className="h-8 w-8 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <ContextMediaManagerPanel {...props} />
      </div>
    </div>
  );
}
