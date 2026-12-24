import React, { useCallback, useEffect, useState } from 'react';
import {
  CloudSun,
  Newspaper,
  Pause,
  Play,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  fetchFrankfurterForexRates,
  fetchLiveNewsAndFinanceRss,
  fetchOpenMeteoCityWeather,
  fetchStockTickerItems,
  type ForexSnapshot,
  type LiveRssHeadline,
  type OpenMeteoWeatherSnapshot,
  type StockTickerItem,
} from '../services/liveSources';

interface LiveTickerBarProps {
  city: string;
  refreshIntervalSec: number;
  paused: boolean;
  onTogglePause: () => void;
  onOpenNews?: () => void;
}

export const LiveTickerBar: React.FC<LiveTickerBarProps> = ({
  city,
  refreshIntervalSec,
  paused,
  onTogglePause,
  onOpenNews,
}) => {
  const [headlines, setHeadlines] = useState<LiveRssHeadline[]>([]);
  const [forex, setForex] = useState<ForexSnapshot | null>(null);
  const [stocks, setStocks] = useState<StockTickerItem[]>([]);
  const [weather, setWeather] = useState<OpenMeteoWeatherSnapshot | null>(null);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedLabel, setUpdatedLabel] = useState('');

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [rssRes, fxRes, stockRes, wxRes] = await Promise.all([
        fetchLiveNewsAndFinanceRss(),
        fetchFrankfurterForexRates(),
        fetchStockTickerItems(),
        fetchOpenMeteoCityWeather(city || 'תל אביב-יפו'),
      ]);
      setHeadlines(rssRes.items);
      setForex(fxRes);
      setStocks(stockRes);
      setWeather(wxRes);
      setUpdatedLabel(
        new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }),
      );
    } finally {
      setRefreshing(false);
    }
  }, [city]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (paused) return;
    const ms = Math.max(60, Math.min(180, refreshIntervalSec)) * 1000;
    const id = window.setInterval(() => {
      void loadAll();
    }, ms);
    return () => window.clearInterval(id);
  }, [paused, refreshIntervalSec, loadAll]);

  useEffect(() => {
    if (paused || headlines.length <= 1) return;
    const id = window.setInterval(() => {
      setHeadlineIndex((i) => (i + 1) % headlines.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, [paused, headlines.length]);

  const activeHeadline = headlines[headlineIndex % Math.max(1, headlines.length)];

  return (
    <section
      dir="rtl"
      aria-label="טיקר חי של חדשות, שוק ההון, מט״ח ומזג אוויר"
      className="mt-6 rounded-2xl bg-white/92 dark:bg-[#091b16]/92 backdrop-blur-xl border border-[#dce3d7] dark:border-[#1c362d] px-3.5 py-2.5 shadow-sm space-y-2"
    >
      {/* Row 1: Breaking Google News RSS + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenNews}
            className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0"
          >
            <Newspaper className="w-3 h-3" />
            <span>מבזקים</span>
          </button>
          {activeHeadline ? (
            <a
              href={activeHeadline.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0f5e43] dark:hover:text-emerald-300 truncate"
            >
              {activeHeadline.titleHe}
            </a>
          ) : (
            <span className="text-slate-500">טוען מבזקי חדשות וכלכלה...</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
          {weather && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#112620] text-slate-700 dark:text-slate-200 font-semibold">
              <CloudSun className="w-3 h-3 text-amber-500" />
              <span>
                {weather?.city || ''} {weather?.tempC ?? '--'}°
              </span>
            </span>
          )}
          {updatedLabel && <span className="font-mono">{updatedLabel}</span>}
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'חדש עדכון חי' : 'השהה עדכון חי'}
            className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-[#112620] hover:bg-slate-200 dark:hover:bg-[#19352b] flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={refreshing}
            aria-label="רענן נתוני שוק וחדשות"
            className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-[#112620] hover:bg-slate-200 dark:hover:bg-[#19352b] flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Row 2: Forex (Frankfurter) + Pluggable Stocks Quote Slot */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-[11px] border-t border-slate-200/70 dark:border-emerald-900/45 pt-2">
        {forex?.rates.slice(0, 3).map((fx) => (
          <div
            key={fx.pair}
            className="px-2 py-1 rounded-lg bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="font-extrabold text-amber-900 dark:text-amber-200">{fx.pair}</span>
            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
              ₪{fx.rate.toFixed(2)}
            </span>
          </div>
        ))}

        {stocks.map((st) => {
          const up = st.changePct >= 0;
          return (
            <div
              key={st.symbol}
              className="px-2 py-1 rounded-lg bg-slate-100/85 dark:bg-[#10241d] border border-slate-200/70 dark:border-emerald-900/50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span className="font-bold text-slate-800 dark:text-slate-100">{st.nameHe}</span>
              <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {st.currency === 'USD' ? `$${st.price.toFixed(2)}` : st.price.toLocaleString('en-US')}
              </span>
              <span
                className={`font-mono font-bold inline-flex items-center gap-0.5 ${
                  up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                <span>
                  {up ? '+' : ''}
                  {st.changePct.toFixed(2)}%
                </span>
              </span>
            </div>
          );
        })}

        <span className="mr-auto text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
          מקורות: Google News RSS · Frankfurter · Open-Meteo (CC BY 4.0)
        </span>
      </div>
    </section>
  );
};
