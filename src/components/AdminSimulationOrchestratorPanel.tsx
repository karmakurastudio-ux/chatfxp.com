import { useMemo, useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  FastForward,
  Heart,
  MailCheck,
  MessageCircle,
  Pause,
  Play,
  Power,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Users,
  AlertTriangle,
} from 'lucide-react';
import {
  SYSTEM_SIMULATED_PROFILES_50,
  type ScheduledSimAction,
  type SimulatedDirectMessage,
  type SimulationOrchestratorState,
  type SubsystemHealthCheck,
} from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';

interface AdminSimulationOrchestratorPanelProps {
  state: SimulationOrchestratorState;
  onChangeState: (next: SimulationOrchestratorState) => void;
  scheduledActions: ScheduledSimAction[];
  executedActions: ScheduledSimAction[];
  onExecuteNextAction: () => void;
  onRunFullMatrix: () => void;
  matrixResult: {
    messages: SimulatedDirectMessage[];
    statsByUid: Record<string, { sent: number; received: number }>;
    totalMessages: number;
    allUsersValidated: boolean;
  };
  healthChecks: SubsystemHealthCheck[];
  onStartDirectChat?: (profile: PublicProfile) => void;
  onToast?: (msg: string) => void;
}

const CHANNEL_LABELS: Record<SimulatedDirectMessage['channel'], string> = {
  dm: 'הודעה ישירה',
  group: 'קבוצה',
  dating: 'היכרויות',
  forum_ping: 'פורום',
};

const ACTION_KIND_LABELS: Record<ScheduledSimAction['kind'], string> = {
  dm_wave: 'גל הודעות 50×50',
  dating_match: 'התאמת היכרות',
  forum_post: 'דיון פורום',
  group_join: 'הצטרפות לקבוצה',
  page_review: 'תגובת במה/דף',
  friend_greet: 'ברכת חברים ולילה',
};

export function AdminSimulationOrchestratorPanel({
  state,
  onChangeState,
  scheduledActions,
  executedActions,
  onExecuteNextAction,
  onRunFullMatrix,
  matrixResult,
  healthChecks,
  onStartDirectChat,
  onToast,
}: AdminSimulationOrchestratorPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUid, setSelectedUid] = useState<string>(SYSTEM_SIMULATED_PROFILES_50[0].uid);
  const [inspectorDirection, setInspectorDirection] = useState<'sent' | 'received'>('sent');
  const [subView, setSubView] = useState<'profiles' | 'schedule' | 'health'>('profiles');

  const activeSet = useMemo(() => new Set(state.activeProfileIds), [state.activeProfileIds]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SYSTEM_SIMULATED_PROFILES_50;
    return SYSTEM_SIMULATED_PROFILES_50.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.topics.some((t) => t.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const selectedProfile = useMemo(
    () => SYSTEM_SIMULATED_PROFILES_50.find((p) => p.uid === selectedUid) || SYSTEM_SIMULATED_PROFILES_50[0],
    [selectedUid]
  );

  const selectedProfileMessages = useMemo(() => {
    if (!selectedProfile) return [];
    return matrixResult.messages.filter((m) =>
      inspectorDirection === 'sent' ? m.fromUid === selectedProfile.uid : m.toUid === selectedProfile.uid
    );
  }, [matrixResult.messages, selectedProfile, inspectorDirection]);

  const selectedStats = matrixResult.statsByUid[selectedProfile.uid] || { sent: 0, received: 0 };

  const toggleAllProfiles = (enableAll: boolean) => {
    const nextIds = enableAll ? SYSTEM_SIMULATED_PROFILES_50.map((p) => p.uid) : [];
    onChangeState({
      ...state,
      enabled: enableAll,
      running: enableAll ? state.running : false,
      activeProfileIds: nextIds,
    });
    onToast?.(
      enableAll
        ? 'כל 50 הפרופילים הפעילים הופעלו בהצלחה בכל המתחמים.'
        : 'הסימולציה הושהתה — הפרופילים הוסתרו עד להפעלה מחדש.'
    );
  };

  const toggleSingleProfile = (uid: string) => {
    const exists = activeSet.has(uid);
    const nextIds = exists
      ? state.activeProfileIds.filter((id) => id !== uid)
      : [...state.activeProfileIds, uid];
    onChangeState({
      ...state,
      enabled: nextIds.length > 0,
      activeProfileIds: nextIds,
    });
  };

  const allOk = healthChecks.every((h) => h.status === 'ok');

  return (
    <div className="space-y-4 text-right" dir="rtl">
      {/* Header Control Bar */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-gradient-to-l from-emerald-50/90 via-white to-amber-50/70 dark:from-emerald-950/35 dark:via-slate-900 dark:to-amber-950/20 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                מנוע סימולציה פנימי (100% In-House)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/5 dark:bg-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                {state.activeProfileIds.length} / 50 פרופילים פעילים
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200 text-[11px] font-semibold">
                <MailCheck className="w-3.5 h-3.5" />
                {matrixResult.totalMessages.toLocaleString('he-IL')} הודעות מאומתות (50×50)
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              תזמור 50 פרופילים פעילים, פעילות מתוזמנת מראש ואימות תקשורת 50×50
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              פועל באופן מקומי ומאובטח ללא מפתחות API חיצוניים וללא עומס כתיבות על מסד הנתונים. כל 50 הפרופילים משולבים חי בפורומים, דפים, קבוצות, חברים והיכרויות.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeState({
                  ...state,
                  enabled: true,
                  running: !state.running,
                  activeProfileIds:
                    state.activeProfileIds.length > 0
                      ? state.activeProfileIds
                      : SYSTEM_SIMULATED_PROFILES_50.map((p) => p.uid),
                })
              }
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                state.running && state.enabled
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {state.running && state.enabled ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  השהה תזמון חי
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  הפעל תזמון חי
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onExecuteNextAction();
                onToast?.('בוצעה הפעולה המתוזמנת הבאה והוזרמה למתחם הרלוונטי.');
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 inline-flex items-center gap-1.5"
            >
              <FastForward className="w-3.5 h-3.5" />
              בצע פעולה עכשיו
            </button>

            <button
              type="button"
              onClick={() => {
                onRunFullMatrix();
                onToast?.('מטריצת 50×50 (2,500 הודעות עבריות עם ברכה, ציטוט וסיכום) רועננה ואומתה!');
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              הרץ אימות 50×50 מחדש
            </button>

            <button
              type="button"
              onClick={() => toggleAllProfiles(!state.enabled)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 ${
                state.enabled
                  ? 'border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  : 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {state.enabled ? 'כבה 50 פרופילים' : 'הפעל את כל 50 הפרופילים'}
            </button>
          </div>
        </div>

        {/* Speed & Sub-View Bar */}
        <div className="mt-3 pt-3 border-t border-emerald-200/70 dark:border-emerald-900/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">קצב פעילות מתוזמנת:</span>
            {(
              [
                { id: 'slow', label: 'איטי (45ש׳)' },
                { id: 'normal', label: 'רגיל (22ש׳)' },
                { id: 'fast', label: 'מהיר (10ש׳)' },
              ] as const
            ).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => onChangeState({ ...state, speed: sp.id })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  state.speed === sp.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubView('profiles')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                subView === 'profiles'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              50 פרופילים והודעות (50×50)
            </button>
            <button
              type="button"
              onClick={() => setSubView('schedule')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                subView === 'schedule'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              לו״ז מתוכנן מראש ({scheduledActions.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView('health')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                subView === 'health'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              בדיקת תקינות מתחמים {allOk ? '✓' : '!'}
            </button>
          </div>
        </div>
      </div>

      {/* Compact Health Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {healthChecks.map((hc) => (
          <div
            key={hc.id}
            className={`rounded-xl border p-2.5 ${
              hc.status === 'ok'
                ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/25'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                {hc.labelHe.split(' ')[0]}
              </span>
              {hc.status === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
              {hc.metricHe}
            </div>
          </div>
        ))}
      </div>

      {/* SUBVIEW 1: 50 PROFILES + 50×50 MESSAGE INSPECTOR */}
      {subView === 'profiles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left/Right Directory of 50 profiles */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden flex flex-col max-h-[460px]">
            <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="חפש בין 50 הפרופילים לפי שם, עיר או תחום..."
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                {filteredProfiles.length}/50
              </span>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 flex-1">
              {filteredProfiles.map((profile, idx) => {
                const isSelected = profile.uid === selectedProfile.uid;
                const isActive = activeSet.has(profile.uid) && state.enabled;
                const st = matrixResult.statsByUid[profile.uid] || { sent: 0, received: 0 };
                return (
                  <div
                    key={profile.uid}
                    onClick={() => setSelectedUid(profile.uid)}
                    className={`p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/90 dark:bg-emerald-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[10px] font-mono text-slate-400 w-5 text-center shrink-0">
                        #{idx + 1}
                      </span>
                      <img
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        loading="lazy"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {profile.displayName}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {profile.datingAge ? `${profile.datingAge} · ` : ''}{profile.city}
                          </span>
                        </div>
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-300 truncate">
                          נשלחו {st.sent} · התקבלו {st.received} · {profile.topics.slice(0, 2).join(', ')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSingleProfile(profile.uid);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {isActive ? 'פעיל' : 'מושהה'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Profile Inspector + 50 Sent / 50 Received Messages */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden flex flex-col max-h-[460px]">
            {/* Profile card header */}
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={selectedProfile.avatarUrl}
                  alt={selectedProfile.displayName}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-emerald-400 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {selectedProfile.displayName}
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500">@{selectedProfile.handle}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                    {selectedProfile.city}
                    {selectedProfile.datingAge ? ` · גיל ${selectedProfile.datingAge}` : ''} · {selectedProfile.bio}
                  </p>
                </div>
              </div>

              {onStartDirectChat && (
                <button
                  type="button"
                  onClick={() => onStartDirectChat(selectedProfile)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  פתח צ׳אט ישיר
                </button>
              )}
            </div>

            {/* Sent / Received Switcher */}
            <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInspectorDirection('sent')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                    inspectorDirection === 'sent'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Send className="w-3 h-3" />
                  הודעות שנשלחו ({selectedStats.sent}/50)
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorDirection('received')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                    inspectorDirection === 'received'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <MailCheck className="w-3 h-3" />
                  הודעות שהתקבלו ({selectedStats.received}/50)
                </button>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {selectedStats.sent === 50 && selectedStats.received === 50
                  ? '✓ אימות 50×50 תקין'
                  : 'ממתין לאימות'}
              </span>
            </div>

            {/* 50 messages scrollable list */}
            <div className="overflow-y-auto p-3 space-y-2 flex-1">
              {selectedProfileMessages.map((msg, idx) => (
                <div
                  key={msg.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-2.5 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      #{idx + 1}{' '}
                      {inspectorDirection === 'sent' ? `אל ${msg.toName}` : `מאת ${msg.fromName}`}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 text-[10px] font-semibold">
                      {CHANNEL_LABELS[msg.channel]} · מאומת ✓
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">{msg.greetingHe}</p>
                  <p className="text-xs text-amber-800 dark:text-amber-300 italic">{msg.quoteHe}</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">{msg.doneTasksSummaryHe}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 2: PLANNED SCHEDULE AHEAD & LIVE EXECUTED FEED */}
      {subView === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3.5 space-y-2.5 max-h-[430px] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-emerald-600" />
                תור פעולות מתוכננות מראש ({scheduledActions.length})
              </h4>
              <span className="text-[11px] text-slate-500">
                {state.running ? 'רץ אוטומטית' : 'מושהה'}
              </span>
            </div>
            {scheduledActions.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-slate-100 dark:border-slate-800 p-2.5 flex items-start gap-2.5 bg-slate-50/60 dark:bg-slate-950/35"
              >
                <img
                  src={act.actorAvatar}
                  alt={act.actorName}
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {act.summaryHe}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 text-[10px] font-semibold shrink-0">
                      {ACTION_KIND_LABELS[act.kind]}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                    {act.payloadTextHe}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3.5 space-y-2.5 max-h-[430px] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                פעולות שבוצעו בזמן אמת ({executedActions.length})
              </h4>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                סה״כ בוצעו: {state.executedActionCount}
              </span>
            </div>
            {executedActions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                לחצו על ״בצע פעולה עכשיו״ או השאירו את התזמון פועל כדי לראות כאן אינטראקציות חיות.
              </div>
            ) : (
              executedActions.map((act) => (
                <div
                  key={`${act.id}-${act.executedAt || ''}`}
                  className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 p-2.5 flex items-start gap-2.5 bg-emerald-50/40 dark:bg-emerald-950/20"
                >
                  <img
                    src={act.actorAvatar}
                    alt={act.actorName}
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {act.summaryHe}
                      </span>
                      <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 shrink-0">
                        בוצע ✓
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {act.payloadTextHe}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW 3: FULL SUBSYSTEM HEALTH MATRIX */}
      {subView === 'health' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {healthChecks.map((hc) => (
            <div
              key={hc.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 flex items-start gap-3"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  hc.status === 'ok'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                }`}
              >
                {hc.id === 'dating' ? (
                  <Heart className="w-5 h-5" />
                ) : hc.status === 'ok' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{hc.labelHe}</h4>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {hc.metricHe}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{hc.detailHe}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
