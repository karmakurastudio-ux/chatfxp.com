import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  Gauge,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  createAdminTask,
  deleteAdminTask,
  fetchAdminAiQuota,
  fetchAdminTasks,
  isApiConfigured,
  patchAdminTask,
  planAdminTasksWithAi,
  streamAdminDraftWithAi,
  type ApiContentTask,
  type ApiQuotaSnapshot,
} from '../services/apiClient';

interface AdminAiTaskPlannerPanelProps {
  currentEmail?: string;
  currentDisplayName?: string;
}

const VERTICAL_OPTIONS = [
  { id: 'forum', label: 'פורומים ודיונים' },
  { id: 'ask', label: 'שאל את הקהילה' },
  { id: 'nightlife', label: 'חיי לילה ומוזיקה' },
  { id: 'stage', label: 'במה וספרות' },
  { id: 'sector51', label: 'סקטור 51 · טק ו-AI' },
  { id: 'news', label: 'חדשות ומבזקים' },
  { id: 'tips', label: 'טיפים ופרחים' },
  { id: 'partners', label: 'שותפים לטיול' },
  { id: 'marketplace', label: 'לוח יד שנייה' },
] as const;

const FORMAT_OPTIONS: ReadonlyArray<{ id: ApiContentTask['format']; label: string; modelHint: string }> = [
  { id: 'post', label: 'פוסט קהילה', modelHint: 'Llama 3.1 8B Fast' },
  { id: 'reel', label: 'תסריט רילס', modelHint: 'Llama 3.1 8B Fast' },
  { id: 'poll', label: 'סקר הצבעה', modelHint: 'Llama 3.1 8B Fast' },
  { id: 'article', label: 'כתבה קצרה', modelHint: 'Llama 3.1 8B Fast' },
  { id: 'tags', label: 'תגיות וכותרות', modelHint: 'Llama 3.2 1B (חסכוני)' },
];

const STATUS_META: Record<ApiContentTask['status'], { label: string; pillClass: string }> = {
  todo: { label: 'לביצוע', pillClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
  in_progress: { label: 'בעבודה', pillClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300' },
  review: { label: 'בסקירה', pillClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' },
  done: { label: 'הושלם', pillClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' },
};

export function AdminAiTaskPlannerPanel({
  currentEmail = 'founder@chatfxp.com',
}: AdminAiTaskPlannerPanelProps) {
  const apiReady = isApiConfigured();
  const [quota, setQuota] = useState<ApiQuotaSnapshot | null>(null);
  const [tasks, setTasks] = useState<ApiContentTask[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | ApiContentTask['status']>('all');

  // Planner form state
  const [goal, setGoal] = useState('');
  const [planVertical, setPlanVertical] = useState('forum');
  const [planCount, setPlanCount] = useState(3);
  const [planMode, setPlanMode] = useState<'fast' | 'quality'>('fast');
  const [planning, setPlanning] = useState(false);

  // Manual quick task state (always works even at 0 Neurons)
  const [manualTitle, setManualTitle] = useState('');
  const [manualBrief, setManualBrief] = useState('');

  // Streaming SSE Draft Generator state
  const [selectedTask, setSelectedTask] = useState<ApiContentTask | null>(null);
  const [draftFormat, setDraftFormat] = useState<ApiContentTask['format']>('post');
  const [draftPromptTitle, setDraftPromptTitle] = useState('');
  const [draftPromptBrief, setDraftPromptBrief] = useState('');
  const [draftVertical, setDraftVertical] = useState('forum');
  const [streamedText, setStreamedText] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [activeModelLabel, setActiveModelLabel] = useState('');
  const [copied, setCopied] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  // Banner feedback & 429 guard notice
  const [notice, setNotice] = useState<string>('');
  const [rateLimitAlert, setRateLimitAlert] = useState<{ error: string; hint?: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadBoardAndQuota = useCallback(async () => {
    if (!apiReady) return;
    setLoadingBoard(true);
    try {
      const [qRes, tRes] = await Promise.all([
        fetchAdminAiQuota(currentEmail),
        fetchAdminTasks(currentEmail),
      ]);
      if (qRes.ok && qRes.quota) setQuota(qRes.quota);
      if (tRes.ok) setTasks(tRes.tasks);
    } finally {
      setLoadingBoard(false);
    }
  }, [apiReady, currentEmail]);

  useEffect(() => {
    void loadBoardAndQuota();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadBoardAndQuota]);

  const handleGeneratePlan = async (e: FormEvent, simulate429 = false) => {
    e.preventDefault();
    const cleanGoal = goal.trim() || (simulate429 ? 'בדיקת מגבלת 429' : '');
    if (cleanGoal.length < 3) {
      setNotice('נא להזין נושא או מטרת קמפיין לתכנון (3 תווים לפחות).');
      return;
    }
    setPlanning(true);
    setRateLimitAlert(null);
    setNotice('');
    try {
      const res = await planAdminTasksWithAi(
        {
          goal: cleanGoal,
          vertical: planVertical,
          taskCount: planCount,
          mode: planMode,
          autoSave: true,
          simulate429,
        },
        currentEmail,
      );
      if (res.quota) setQuota(res.quota);
      if (!res.ok) {
        if (res.status === 429) {
          setRateLimitAlert({
            error: res.error || 'הגעת למגבלת ה-Neurons היומית.',
            hint: res.fallbackHintHe,
          });
        } else {
          setNotice(res.error || 'יצירת התוכנית נכשלה.');
        }
        return;
      }
      if (Array.isArray(res.savedTasks) && res.savedTasks.length > 0) {
        setTasks((prev) => [...(res.savedTasks ?? []), ...(prev ?? [])]);
      }
      setGoal('');
      setNotice(
        `נוצרו ונשמרו ${res.savedTasks?.length || 0} משימות בלוח השיתופי (${res.modelUsed || '8B'})${
          res.downgradedFromQuality ? ' · עבר אוטומטית למודל 8B לשמירה על תקציב Free Tier' : ''
        }`,
      );
    } finally {
      setPlanning(false);
    }
  };

  const handleAddManualTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const due = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const res = await createAdminTask(
      {
        campaignTitle: 'משימה ידנית',
        title: manualTitle.trim(),
        vertical: planVertical,
        format: draftFormat,
        dueDate: due,
        brief: manualBrief.trim() || 'משימה ידנית שנוספה ללוח העורכים.',
      },
      currentEmail,
    );
    if (res.ok && res.task) {
      setTasks((prev) => [res.task!, ...prev]);
      setManualTitle('');
      setManualBrief('');
      setNotice('המשימה נוספה ללוח השיתופי ב-D1.');
    }
  };

  const handleStatusChange = async (task: ApiContentTask, nextStatus: ApiContentTask['status']) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    const res = await patchAdminTask(task.id, { status: nextStatus }, currentEmail);
    if (!res.ok) {
      void loadBoardAndQuota();
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTask?.id === taskId) setSelectedTask(null);
    await deleteAdminTask(taskId, currentEmail);
  };

  const handleLoadTaskToGenerator = (task: ApiContentTask) => {
    setSelectedTask(task);
    setDraftPromptTitle(task.title);
    setDraftPromptBrief(task.brief);
    setDraftVertical(task.vertical);
    setDraftFormat(task.format);
    if (task.draft_content) setStreamedText(task.draft_content);
  };

  const handleStartStream = async (simulate429 = false) => {
    const title = draftPromptTitle.trim() || selectedTask?.title || (simulate429 ? 'בדיקת 429' : '');
    const brief = draftPromptBrief.trim() || selectedTask?.brief || '';
    if (!title && !brief) {
      setNotice('בחר משימה מהלוח או הזן כותרת ובריף לפני הפעלת המחולל.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreaming(true);
    setRateLimitAlert(null);
    setNotice('');
    setStreamedText('');

    const result = await streamAdminDraftWithAi(
      {
        taskId: selectedTask?.id,
        title,
        brief,
        vertical: draftVertical,
        format: draftFormat,
        maxTokens: draftFormat === 'tags' ? 220 : 420,
        simulate429,
      },
      {
        signal: controller.signal,
        devEmail: currentEmail,
        onMeta: (meta) => {
          if (meta.model) setActiveModelLabel(meta.model);
          if (meta.quota) setQuota(meta.quota);
        },
        onToken: (token) => {
          setStreamedText((prev) => prev + token);
        },
        onDone: () => {
          setStreaming(false);
        },
      },
    );

    setStreaming(false);
    if (result.quota) setQuota(result.quota);
    if (!result.ok) {
      if (result.status === 429) {
        setRateLimitAlert({
          error: result.error || 'תקציב ה-AI מוצה.',
          hint: result.fallbackHintHe,
        });
      } else {
        setNotice(result.error || 'שגיאה בהזרמת הטיוטה.');
      }
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setNotice('יצירת הטיוטה נעצרה.');
  };

  const handleSaveDraftToTask = async () => {
    if (!selectedTask || !streamedText.trim()) return;
    setSavingDraft(true);
    try {
      const res = await patchAdminTask(
        selectedTask.id,
        { draftContent: streamedText, status: 'review' },
        currentEmail,
      );
      if (res.ok && res.task) {
        setTasks((prev) => prev.map((t) => (t.id === res.task!.id ? res.task! : t)));
        setSelectedTask(res.task);
        setNotice('הטיוטה נשמרה למשימה ועברה לסטטוס "בסקירה".');
      }
    } finally {
      setSavingDraft(false);
    }
  };

  const visibleTasks =
    statusFilter === 'all' ? tasks : tasks.filter((t) => t.status === statusFilter);
  const globalPct = quota ? Math.min(100, Math.round((quota.globalUsed / quota.globalLimit) * 100)) : 0;
  const userPct = quota ? Math.min(100, Math.round((quota.userUsed / quota.userLimit) * 100)) : 0;

  return (
    <div dir="rtl" className="space-y-4">
      {/* Slim Free-Tier Neuron Budget Meter */}
      <div
        data-testid="ai-quota-meter"
        className="rounded-2xl bg-white/85 dark:bg-[#0d1e19]/90 border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#0f5e43]/15 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                מתכנן משימות AI ומחולל תוכן (עד 50 עורכים · Cloudflare Free Tier)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                תקציב יומי משותף: 8,500 Neurons (רזרבת ביטחון מתחת ל-10,000) · איפוס ב-00:00 UTC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {import.meta.env.DEV && (
              <button
                type="button"
                data-testid="simulate-429-btn"
                onClick={(e) => void handleGeneratePlan(e, true)}
                className="h-7 px-2.5 rounded-lg border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[11px] font-semibold"
              >
                בדוק 429
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadBoardAndQuota()}
              disabled={loadingBoard}
              className="h-7 px-2.5 rounded-lg border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:border-[#0f5e43]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBoard ? 'animate-spin' : ''}`} />
              <span>רענן</span>
            </button>
          </div>
        </div>

        {!apiReady ? (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/70 dark:border-amber-700/60 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            ממתין לחיבור שרת Cloudflare Workers (<code className="font-mono">/api/admin/ai/*</code>) — פועל כרגע במצב תצוגה מקדימה מקומי.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
            <div className="rounded-xl bg-[#f6f8f4] dark:bg-[#081612] p-2.5 border border-black/5 dark:border-white/10 space-y-1">
              <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100">
                <span>תקציב צוות יומי</span>
                <span className="font-mono tabular-nums">
                  {quota ? `${quota.globalUsed}/${quota.globalLimit}` : '...'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#0f5e43] dark:bg-emerald-400 transition-all"
                  style={{ width: `${globalPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#f6f8f4] dark:bg-[#081612] p-2.5 border border-black/5 dark:border-white/10 space-y-1">
              <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100">
                <span>המכסה האישית שלך</span>
                <span className="font-mono tabular-nums">
                  {quota ? `${quota.userUsed}/${quota.userLimit}` : '...'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#c79236] transition-all"
                  style={{ width: `${userPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#f6f8f4] dark:bg-[#081612] p-2.5 border border-black/5 dark:border-white/10 flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-slate-100">מודל איכותי 70B</span>
              <span className="font-mono font-bold text-[#0f5e43] dark:text-emerald-300">
                {quota ? `${quota.heavyRemaining}/${quota.heavyLimit} נותרו` : '...'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Graceful 429 Rate Limit / Daily Budget Exhausted Alert */}
      {rateLimitAlert && (
        <div
          role="alert"
          data-testid="ai-429-alert"
          className="rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-300 dark:border-rose-700 p-3 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1">
            <div className="font-bold">{rateLimitAlert.error}</div>
            {rateLimitAlert.hint && <p className="opacity-90">{rateLimitAlert.hint}</p>}
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300/70 dark:border-emerald-700/60 px-3 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {/* AI Structured JSON Campaign Planner */}
      <form
        onSubmit={(e) => void handleGeneratePlan(e, false)}
        className="rounded-2xl bg-white/85 dark:bg-[#0d1e19]/90 border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
          <Sparkles className="w-4 h-4 text-[#c79236]" />
          <span>מתכנן משימות קמפיין מובנה (JSON → נשמר אוטומטית ב-D1 ל-50 העורכים)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="למשל: קמפיין פתיחת סמסטר לסטודנטים, סדרת טיפים לטיול בתאילנד..."
            className="md:col-span-6 h-9 px-3 rounded-xl bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
          />
          <select
            value={planVertical}
            onChange={(e) => setPlanVertical(e.target.value)}
            aria-label="בחר מתחם"
            className="md:col-span-2 h-9 px-2 rounded-xl bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white"
          >
            {VERTICAL_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
          <select
            value={planMode}
            onChange={(e) => setPlanMode(e.target.value as 'fast' | 'quality')}
            aria-label="מצב מודל"
            className="md:col-span-2 h-9 px-2 rounded-xl bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white"
          >
            <option value="fast">מהיר (8B Fast)</option>
            <option value="quality">איכותי (70B · מוגבל)</option>
          </select>
          <button
            type="submit"
            disabled={planning || !apiReady}
            data-testid="ai-plan-submit"
            className="md:col-span-2 h-9 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{planning ? 'מתכנן...' : `תכנן ${planCount} משימות`}</span>
          </button>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span>כמות משימות:</span>
          {[2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPlanCount(n)}
              className={`px-2 py-0.5 rounded-md font-mono font-bold ${
                planCount === n ? 'bg-[#0f5e43] text-white' : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </form>

      {/* Main Split: Shared 50-Editor Task Board (Right) + Streaming SSE Draft Generator (Left) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Shared Task Board */}
        <div className="lg:col-span-6 rounded-2xl bg-white/85 dark:bg-[#0d1e19]/90 border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              לוח משימות תוכן משותף ({visibleTasks.length})
            </h4>
            <div className="flex items-center gap-1 flex-wrap">
              {(['all', 'todo', 'in_progress', 'review', 'done'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`h-6 px-2 rounded-lg text-[10.5px] font-bold ${
                    statusFilter === st
                      ? 'theme-accent-btn'
                      : 'bg-black/5 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st === 'all' ? 'הכל' : STATUS_META[st].label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Manual Task Add */}
          <form onSubmit={(e) => void handleAddManualTask(e)} className="flex items-center gap-1.5">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="הוסף משימה ידנית ללוח (ללא צריכת AI)..."
              className="flex-1 h-8 px-2.5 rounded-lg bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs"
            />
            <button
              type="submit"
              disabled={!manualTitle.trim() || !apiReady}
              className="h-8 px-2.5 rounded-lg bg-[#0f5e43] text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-45"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>הוסף</span>
            </button>
          </form>

          <div className="space-y-2 max-h-[380px] overflow-y-auto pl-0.5">
            {visibleTasks.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                אין משימות בתצוגה זו. צור תוכנית AI או הוסף משימה ידנית.
              </div>
            ) : (
              visibleTasks.map((task) => {
                const isSelected = selectedTask?.id === task.id;
                return (
                  <div
                    key={task.id}
                    className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
                      isSelected
                        ? 'border-[#0f5e43] bg-emerald-50/60 dark:bg-emerald-950/35'
                        : 'border-[#e2e5dc] dark:border-[#1c352c] bg-white/80 dark:bg-[#081612]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          {task.title}
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {task.campaign_title} · {task.vertical} · {task.format} · יעד {task.due_date}
                        </div>
                      </div>
                      <select
                        value={task.status}
                        onChange={(e) =>
                          void handleStatusChange(task, e.target.value as ApiContentTask['status'])
                        }
                        aria-label="סטטוס משימה"
                        className={`h-6 px-1.5 rounded-md text-[10px] font-bold border-0 cursor-pointer ${STATUS_META[task.status].pillClass}`}
                      >
                        <option value="todo">לביצוע</option>
                        <option value="in_progress">בעבודה</option>
                        <option value="review">בסקירה</option>
                        <option value="done">הושלם</option>
                      </select>
                    </div>

                    {task.brief && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                        {task.brief}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadTaskToGenerator(task)}
                        className="h-7 px-2.5 rounded-lg bg-[#0f5e43]/12 text-[#0f5e43] dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#0f5e43]/20"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>טען למחולל טיוטות</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTask(task.id)}
                        aria-label="מחק משימה"
                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Streaming SSE Draft Generator */}
        <div className="lg:col-span-6 rounded-2xl bg-white/85 dark:bg-[#0d1e19]/90 border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              <Wand2 className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
              <span>מחולל טיוטות בזמן אמת (Streaming SSE)</span>
            </h4>
            {activeModelLabel && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                {activeModelLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {FORMAT_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDraftFormat(f.id)}
                title={f.modelHint}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                  draftFormat === f.id
                    ? 'theme-accent-btn'
                    : 'bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={draftPromptTitle}
            onChange={(e) => setDraftPromptTitle(e.target.value)}
            placeholder="כותרת הטיוטה או המשימה..."
            className="h-9 px-3 rounded-xl bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs"
          />
          <textarea
            rows={2}
            value={draftPromptBrief}
            onChange={(e) => setDraftPromptBrief(e.target.value)}
            placeholder="בריף קצר ודגשים לעורך ה-AI..."
            className="px-3 py-2 rounded-xl bg-[#f6f8f4] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs resize-none"
          />

          <div className="flex items-center gap-2">
            {streaming ? (
              <button
                type="button"
                data-testid="ai-stream-stop"
                onClick={handleStopStream}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>עצור יצירה</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="ai-stream-start"
                disabled={!apiReady}
                onClick={() => void handleStartStream(false)}
                className="h-9 px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>צור טיוטה בסטרימינג</span>
              </button>
            )}

            {streamedText && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(streamedText);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                  }}
                  className="h-9 px-3 rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-semibold inline-flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'הועתק' : 'העתק'}</span>
                </button>
                {selectedTask && (
                  <button
                    type="button"
                    disabled={savingDraft}
                    onClick={() => void handleSaveDraftToTask()}
                    className="h-9 px-3 rounded-xl bg-[#0f5e43]/15 text-[#0f5e43] dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingDraft ? 'שומר...' : 'שמור למשימה'}</span>
                  </button>
                )}
              </>
            )}
          </div>

          <div
            data-testid="ai-stream-output"
            className="flex-1 min-h-[160px] max-h-[260px] overflow-y-auto rounded-xl bg-[#f8f9f6] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] p-3 text-xs leading-relaxed whitespace-pre-wrap text-slate-900 dark:text-slate-100"
          >
            {streamedText || (
              <span className="text-slate-400">
                הטיוטה תוזרם כאן מילה אחר מילה ב-SSE (עם כפתור עצירה מיידית ותקציב Neurons מוגן)...
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
