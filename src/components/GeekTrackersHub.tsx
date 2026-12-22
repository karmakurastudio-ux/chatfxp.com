import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  BatteryCharging,
  ExternalLink,
  Gamepad2,
  Headphones,
  MessageSquarePlus,
  Plane,
  RefreshCw,
  Rocket,
  Video,
  Zap,
} from 'lucide-react';

interface GeekRocketLaunchItem {
  id: string;
  name: string;
  provider: string;
  rocket: string;
  pad: string;
  location: string;
  net: string;
  statusHe: string;
  missionSummary: string;
  imageUrl: string;
  webcastUrl: string;
}

interface FlightPreset {
  id: string;
  labelHe: string;
  subtitleHe: string;
  lat: number;
  lon: number;
  zoom: number;
}

const FLIGHT_PRESETS: readonly FlightPreset[] = [
  { id: 'bkk', labelHe: 'בנגקוק (BKK)', subtitleHe: 'סוברנבומי ודון מואנג', lat: 13.7563, lon: 100.5018, zoom: 9 },
  { id: 'hkt', labelHe: 'פוקט והדרום', subtitleHe: 'שמי ים אנדמן', lat: 8.1132, lon: 98.3169, zoom: 8 },
  { id: 'usm', labelHe: 'קוסמוי וקופנגן', subtitleHe: 'מפרץ תאילנד', lat: 9.5478, lon: 100.0622, zoom: 9 },
  { id: 'tlv', labelHe: 'נתב״ג וישראל', subtitleHe: 'טיסות יוצאות ונכנסות', lat: 32.0055, lon: 34.8854, zoom: 9 },
  { id: 'corridor', labelHe: 'ציר ישראל–תאילנד', subtitleHe: 'מבט-על בינלאומי', lat: 23.2, lon: 68.5, zoom: 4 },
];

interface NavalPreset {
  id: string;
  labelHe: string;
  subtitleHe: string;
  lat: number;
  lon: number;
  zoom: number;
}

const NAVAL_PRESETS: readonly NavalPreset[] = [
  { id: 'gulf_th', labelHe: 'מפרץ תאילנד', subtitleHe: 'קוסמוי, קופנגן, פטאיה ולם צ׳אבאנג', lat: 10.6, lon: 100.5, zoom: 7 },
  { id: 'andaman', labelHe: 'ים אנדמן ופוקט', subtitleHe: 'יאכטות, מעבורות ואוניות משא', lat: 7.9, lon: 98.4, zoom: 8 },
  { id: 'malacca', labelHe: 'מצר מלאקה וסינגפור', subtitleHe: 'נתיב הספנות העמוס בעולם', lat: 2.2, lon: 102.5, zoom: 7 },
  { id: 'med_il', labelHe: 'נמלי ישראל', subtitleHe: 'חיפה, אשדוד ומזרח הים התיכון', lat: 32.3, lon: 34.6, zoom: 8 },
];

interface EvModelSpot {
  id: string;
  model: string;
  brand: string;
  market: 'thailand' | 'israel' | 'both';
  rangeKm: number;
  batteryKwh: number;
  fastChargeMin: string;
  priceHighlightHe: string;
  communityVerdictHe: string;
}

const EV_SPOTLIGHT: readonly EvModelSpot[] = [
  {
    id: 'ev-byd-seal',
    model: 'BYD Seal Performance',
    brand: 'BYD',
    market: 'both',
    rangeKm: 570,
    batteryKwh: 82.5,
    fastChargeMin: '30 דק׳ (30–80%)',
    priceHighlightHe: 'מוביל מכירות בתאילנד ובישראל · סוללת Blade LFP',
    communityVerdictHe: 'יציבות מעולה בגשמי מונסון בבנגקוק וטווח אמיתי בין עירוני גבוה.',
  },
  {
    id: 'ev-tesla-my',
    model: 'Tesla Model Y (Juniper)',
    brand: 'Tesla',
    market: 'both',
    rangeKm: 551,
    batteryKwh: 78,
    fastChargeMin: '27 דק׳ ב-Supercharger',
    priceHighlightHe: 'רשת Supercharger פעילה בבנגקוק, פוקט, צ׳אנג מאי וישראל',
    communityVerdictHe: 'נוחות נסיעה משודרגת, שקט תא נוסעים וטעינה מהירה ללא אפליקציות מקומיות.',
  },
  {
    id: 'ev-deepal-s07',
    model: 'Deepal S07',
    brand: 'Changan / Deepal',
    market: 'thailand',
    rangeKm: 485,
    batteryKwh: 66.8,
    fastChargeMin: '35 דק׳ DC',
    priceHighlightHe: 'להיט כבישים בתאילנד · תא נוסעים פנורמי ומסך מסתובב',
    communityVerdictHe: 'תמורה חזקה במיוחד לשכירות חודשית או רכישה מקומית בבנגקוק ופוקט.',
  },
  {
    id: 'ev-zeekr-x',
    model: 'Zeekr X / 001',
    brand: 'Zeekr',
    market: 'both',
    rangeKm: 445,
    batteryKwh: 66,
    fastChargeMin: '28 דק׳ (150kW)',
    priceHighlightHe: 'עיצוב אירופאי, מערכת שמע Yamaha וטעינה מהירה',
    communityVerdictHe: 'בחירה אהובה על גיקים ויוצרי תוכן — ממשק רכב מהיר ותצוגה עילית AR-HUD.',
  },
];

interface GamingRoomItem {
  id: string;
  titleHe: string;
  game: string;
  serverRegion: string;
  pingNoteHe: string;
  vibeHe: string;
}

const GAMING_FAN_ROOMS: readonly GamingRoomItem[] = [
  {
    id: 'game-valorant',
    titleHe: 'סקוואד Valorant & CS2 · שרת סינגפור / אירופה',
    game: 'FPS תחרותי',
    serverRegion: 'SG (28ms מתאילנד) / EU',
    pingNoteHe: 'תיאום חדרי אוזניות לקומפ בערבי בנגקוק ות״א',
    vibeHe: 'רציני + כיפי',
  },
  {
    id: 'game-msfs',
    titleHe: 'חובבי סימולטור טיסה MSFS 2024 & VATSIM',
    game: 'Flight Sim',
    serverRegion: 'קו TLV → BKK וירטואלי',
    pingNoteHe: 'טיסות משותפות בזמן אמת מול רדאר ADS-B',
    vibeHe: 'גיקים ותעופה',
  },
  {
    id: 'game-gta-rp',
    titleHe: 'GTA / Steam Deck / Switch — נוודים בדרכים',
    game: 'נייד וקונסולות',
    serverRegion: 'Co-op עולמי',
    pingNoteHe: 'המלצות משחקי טיסה ארוכה ו-Wi-Fi בבתי קפה',
    vibeHe: 'קז׳ואל ומטיילים',
  },
];

function formatCountdown(netIso: string, nowMs: number): string {
  const target = new Date(netIso).getTime();
  if (!Number.isFinite(target)) return 'בקרוב';
  const diff = target - nowMs;
  if (diff <= 0) return 'T+ שוגר / חלון פעיל';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `T-${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `T-${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

export type GeekTrackerTab = 'flights' | 'naval' | 'rockets' | 'ev' | 'gaming';

interface GeekTrackersHubProps {
  initialTab?: GeekTrackerTab;
  onStartTopic?: (title: string, body: string) => void;
  onOpenChatRoom?: () => void;
  onJoinVoiceHeadset?: () => void;
  onJoinVideoCall?: () => void;
}

export function GeekTrackersHub({
  initialTab = 'flights',
  onStartTopic,
  onOpenChatRoom,
  onJoinVoiceHeadset,
  onJoinVideoCall,
}: GeekTrackersHubProps) {
  const [tab, setTab] = useState<GeekTrackerTab>(initialTab);
  const [flightPresetId, setFlightPresetId] = useState<string>('bkk');
  const [navalPresetId, setNavalPresetId] = useState<string>('gulf_th');
  const [evFilter, setEvFilter] = useState<'all' | 'thailand' | 'both'>('all');

  const [launches, setLaunches] = useState<GeekRocketLaunchItem[]>([]);
  const [rocketsLive, setRocketsLive] = useState(false);
  const [loadingRockets, setLoadingRockets] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadRockets = useCallback(async () => {
    setLoadingRockets(true);
    try {
      const res = await fetch('/api/geek-live');
      if (!res.ok) return;
      const data = (await res.json()) as {
        rocketsLive?: boolean;
        launches?: GeekRocketLaunchItem[];
      };
      if (Array.isArray(data.launches)) {
        setLaunches(data.launches);
        setRocketsLive(Boolean(data.rocketsLive));
      }
    } catch {
      // silent fallback
    } finally {
      setLoadingRockets(false);
    }
  }, []);

  useEffect(() => {
    void loadRockets();
  }, [loadRockets]);

  // Live 1-second tick for T-Minus launch countdowns when viewing Rockets tab
  useEffect(() => {
    if (tab !== 'rockets') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [tab]);

  const activeFlightPreset =
    FLIGHT_PRESETS.find((p) => p.id === flightPresetId) || FLIGHT_PRESETS[0];
  const activeNavalPreset =
    NAVAL_PRESETS.find((p) => p.id === navalPresetId) || NAVAL_PRESETS[0];

  const flightIframeSrc = `https://globe.adsbexchange.com/?lat=${activeFlightPreset.lat}&lon=${activeFlightPreset.lon}&zoom=${activeFlightPreset.zoom}&hideSidebar=true&hideButtons=true`;
  const navalIframeSrc = `https://www.vesselfinder.com/aismap?zoom=${activeNavalPreset.zoom}&lat=${activeNavalPreset.lat}&lon=${activeNavalPreset.lon}&width=100%25&height=460&names=true&mmsi=0&track=false&fleet=&fleet_name=&fleet_hide_old_positions=false&clicktoact=false&store_pos=true`;

  const filteredEvs = useMemo(() => {
    if (evFilter === 'all') return EV_SPOTLIGHT;
    return EV_SPOTLIGHT.filter((e) => e.market === evFilter || e.market === 'both');
  }, [evFilter]);

  return (
    <section
      dir="rtl"
      aria-label="מרכז רדאר חי, חלל, רכב חשמלי וגיימינג"
      className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-sm"
    >
      {/* Header & Instant Voice/Video/Chat Room Bar */}
      <div className="px-4 sm:px-5 py-4 border-b border-[#e2e5dc] dark:border-[#1c352c] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white">
            מרכז בקרה ורדאר חי — טיסות, ספינות, שיגורי טילים, EV וגיימינג
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            מפות תעופה וימאות חיות מעל תאילנד והעולם · ספירה לאחור לשיגורי חלל · דיון חי וחדר אוזניות
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {onJoinVoiceHeadset && (
            <button
              type="button"
              onClick={onJoinVoiceHeadset}
              className="min-h-[38px] px-3 rounded-xl theme-accent-btn text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Headphones className="w-3.5 h-3.5 shrink-0" />
              <span>חדר אוזניות חי</span>
            </button>
          )}
          {onJoinVideoCall && (
            <button
              type="button"
              onClick={onJoinVideoCall}
              className="min-h-[38px] px-3 rounded-xl border border-[#d6dbcf] dark:border-[#244338] bg-white dark:bg-[#112620] text-slate-800 dark:text-slate-100 hover:border-[#0f5e43] dark:hover:border-emerald-500 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Video className="w-3.5 h-3.5 shrink-0" />
              <span>וידאו</span>
            </button>
          )}
          {onOpenChatRoom && (
            <button
              type="button"
              onClick={onOpenChatRoom}
              className="min-h-[38px] px-3 rounded-xl border border-[#d6dbcf] dark:border-[#244338] bg-white dark:bg-[#112620] text-slate-800 dark:text-slate-100 hover:border-[#0f5e43] dark:hover:border-emerald-500 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
              <span>צ׳אט גיקים</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive 5-Mode Tracker Navigation Tabs */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-[#e2e5dc] dark:border-[#1c352c] bg-[#f8f7f2] dark:bg-[#091814] flex items-center gap-1.5 overflow-x-auto">
        {(
          [
            { id: 'flights', label: 'רדאר טיסות חי', icon: Plane },
            { id: 'naval', label: 'רדאר ספינות ויאכטות', icon: Anchor },
            { id: 'rockets', label: 'שיגורי טילים', icon: Rocket },
            { id: 'ev', label: 'רכב חשמלי EV', icon: BatteryCharging },
            { id: 'gaming', label: 'גיימינג וסקוואד', icon: Gamepad2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'theme-accent-btn'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/90 dark:hover:bg-[#132922]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: LIVE FLIGHT RADAR (ADS-B EXCHANGE) ── */}
      {tab === 'flights' && (
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {FLIGHT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setFlightPresetId(preset.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    flightPresetId === preset.id
                      ? 'theme-gold-btn font-semibold'
                      : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-[#eae6da] dark:hover:bg-[#19352c]'
                  }`}
                >
                  {preset.labelHe}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              {onStartTopic && (
                <button
                  type="button"
                  onClick={() =>
                    onStartTopic(
                      `מעקב טיסות מעל ${activeFlightPreset.labelHe} — מי באוויר עכשיו?`,
                      `צפייה ברדאר ADS-B באזור ${activeFlightPreset.labelHe} (${activeFlightPreset.subtitleHe}). שתפו מספר טיסה או עדכון משדה התעופה.`,
                    )
                  }
                  className="text-[#0f5e43] dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
                >
                  + פתח דיון טיסות
                </button>
              )}
              <a
                href={flightIframeSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>מסך מלא</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#d6dbcf] dark:border-[#1c352c] bg-[#071310] h-[400px] sm:h-[460px]">
            <iframe
              key={flightIframeSrc}
              src={flightIframeSrc}
              title={`רדאר טיסות חי — ${activeFlightPreset.labelHe}`}
              loading="lazy"
              className="w-full h-full border-0"
              referrerPolicy="no-referrer"
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            מקור חי: ADS-B Exchange · לחצו על כל מטוס במפה לפרטי גובה, מהירות, דגם ומסלול בזמן אמת ({activeFlightPreset.subtitleHe}).
          </p>
        </div>
      )}

      {/* ── TAB 2: LIVE NAVAL & YACHT RADAR (VESSELFINDER AIS) ── */}
      {tab === 'naval' && (
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {NAVAL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setNavalPresetId(preset.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    navalPresetId === preset.id
                      ? 'theme-gold-btn font-semibold'
                      : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-[#eae6da] dark:hover:bg-[#19352c]'
                  }`}
                >
                  {preset.labelHe}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              {onStartTopic && (
                <button
                  type="button"
                  onClick={() =>
                    onStartTopic(
                      `רדאר ימי — תנועת ספינות ויאכטות ב${activeNavalPreset.labelHe}`,
                      `עדכוני שייט, מעבורות וים באזור ${activeNavalPreset.labelHe} (${activeNavalPreset.subtitleHe}).`,
                    )
                  }
                  className="text-[#0f5e43] dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
                >
                  + פתח דיון ימי
                </button>
              )}
              <a
                href={`https://www.vesselfinder.com/?lat=${activeNavalPreset.lat}&lon=${activeNavalPreset.lon}&zoom=${activeNavalPreset.zoom}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>מסך מלא</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#d6dbcf] dark:border-[#1c352c] bg-[#071310] h-[400px] sm:h-[460px]">
            <iframe
              key={navalIframeSrc}
              src={navalIframeSrc}
              title={`רדאר ספינות חי — ${activeNavalPreset.labelHe}`}
              loading="lazy"
              className="w-full h-full border-0"
              referrerPolicy="no-referrer"
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            מקור חי: VesselFinder AIS · מעקב בזמן אמת אחר אוניות, מעבורות איים ויאכטות ({activeNavalPreset.subtitleHe}).
          </p>
        </div>
      )}

      {/* ── TAB 3: LIVE ROCKET LAUNCHES & T-MINUS COUNTDOWN ── */}
      {tab === 'rockets' && (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {rocketsLive
                ? 'מחובר ל-Launch Library 2 בזמן אמת · טיימר ספירה לאחור חי'
                : 'לוח שיגורים קרוב · מתעדכן אוטומטית מהשרת'}
            </div>
            <button
              type="button"
              onClick={() => void loadRockets()}
              className="min-h-[34px] px-3 rounded-lg bg-[#f4f2eb] dark:bg-[#132922] text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-[#eae6da] dark:hover:bg-[#1a352c] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRockets ? 'animate-spin' : ''}`} />
              <span>רענן לוח שיגורים</span>
            </button>
          </div>

          {loadingRockets && launches.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-32 rounded-xl bg-slate-100 dark:bg-[#112620] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {launches.map((launch) => (
                <article
                  key={launch.id}
                  className="rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] bg-[#faf9f5] dark:bg-[#0a1915] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#8c621b] dark:text-[#e2b35b]">
                        {launch.provider} · {launch.statusHe}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono tabular-nums font-bold text-[#0f5e43] dark:text-emerald-400"
                      >
                        {formatCountdown(launch.net, nowMs)}
                      </span>
                    </div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-950 dark:text-white leading-snug">
                      {launch.name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {launch.pad} · {launch.location}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#e2e5dc]/80 dark:border-[#1c352c] flex items-center justify-between gap-2 text-xs">
                    <a
                      href={launch.webcastUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      <span>לשידור השיגור</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {onStartTopic && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartTopic(
                            `שידור שיגור חי: ${launch.name}`,
                            `צופים יחד בשיגור של ${launch.provider} (${launch.location}). קישור לשידור: ${launch.webcastUrl}`,
                          )
                        }
                        className="text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-medium"
                      >
                        + פתח חדר צפייה
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 4: EV LOVERS (THAILAND & ISRAEL ELECTRIC VEHICLES) ── */}
      {tab === 'ev' && (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'כל הדגמים' },
                  { id: 'thailand', label: 'להיטי תאילנד' },
                  { id: 'both', label: 'תאילנד וישראל' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setEvFilter(f.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors ${
                    evFilter === f.id
                      ? 'theme-gold-btn font-semibold'
                      : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {onStartTopic && (
              <button
                type="button"
                onClick={() =>
                  onStartTopic(
                    'דיון רכב חשמלי EV: טעינה מהירה והשכרה בתאילנד ובארץ',
                    'אילו דגמי EV ורשתות טעינה (PTT EV / Tesla / EA Anywhere) הכי משתלמים עכשיו?',
                  )
                }
                className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline"
              >
                + שתף ביקורת או מסלול EV
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredEvs.map((ev) => (
              <article
                key={ev.id}
                className="rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] bg-[#faf9f5] dark:bg-[#0a1915] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-950 dark:text-white">
                    {ev.model}
                  </h3>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#0f5e43] dark:text-emerald-400">
                    {ev.rangeKm} ק״מ WLTP
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                  <span>{ev.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{ev.batteryKwh} kWh</span>
                  <span aria-hidden="true">·</span>
                  <span>טעינה מהירה: {ev.fastChargeMin}</span>
                </div>
                <p className="text-xs font-medium text-[#8c621b] dark:text-[#e2b35b]">
                  {ev.priceHighlightHe}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {ev.communityVerdictHe}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 5: GAMING FAN BASE & SQUADS ── */}
      {tab === 'gaming' && (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {GAMING_FAN_ROOMS.map((room) => (
              <article
                key={room.id}
                className="rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] bg-[#faf9f5] dark:bg-[#0a1915] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8c621b] dark:text-[#e2b35b] font-semibold">
                    <span>{room.game}</span>
                    <span>{room.vibeHe}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white leading-snug">
                    {room.titleHe}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {room.serverRegion}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {room.pingNoteHe}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#e2e5dc]/80 dark:border-[#1c352c]">
                  {onJoinVoiceHeadset && (
                    <button
                      type="button"
                      onClick={onJoinVoiceHeadset}
                      className="flex-1 min-h-[36px] px-3 rounded-lg theme-accent-btn text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Headphones className="w-3.5 h-3.5" />
                      <span>חדר אוזניות</span>
                    </button>
                  )}
                  {onStartTopic && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartTopic(
                          `מחפש סקוואד: ${room.titleHe}`,
                          `מי פנוי למשחק הערב בשרת ${room.serverRegion}? כנסו לחדר האוזניות!`,
                        )
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#ece9df] dark:bg-[#132922] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90"
                    >
                      <Zap className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
