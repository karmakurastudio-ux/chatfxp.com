import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale } from '../core/locale/LocaleContext';
import { cleanDisplayText } from '../core/text/cleanDisplayText';
import {
  fetchLiveCryptoQuotes,
  fetchLiveStockQuotes,
  getCachedMarkets,
  type MarketQuoteItem,
} from '../services/marketsService';
import { fetchResilientRssFeed, getCachedRssArticles } from '../services/rssService';
import { fetchApiEvents, isApiConfigured, type ApiCalendarEvent } from '../services/apiClient';
import type { RssArticle } from '../types/portal';

interface DataFeedContextValue {
  articles: RssArticle[];
  newsArticles: RssArticle[];
  cultureArticles: RssArticle[];
  cryptoQuotes: MarketQuoteItem[];
  stockQuotes: MarketQuoteItem[];
  calendarEvents: ApiCalendarEvent[];
  loading: boolean;
  lastUpdatedAt: number;
  activeReaderArticle: RssArticle | null;
  openArticleReader: (article: RssArticle) => void;
  closeArticleReader: () => void;
  refreshAll: (force?: boolean) => Promise<void>;
}

const DataFeedContext = createContext<DataFeedContextValue | null>(null);

export function DataFeedProvider({ children }: { children: ReactNode }) {
  const { region } = useLocale();
  const [articles, setArticles] = useState<RssArticle[]>(() => getCachedRssArticles());
  const [cryptoQuotes, setCryptoQuotes] = useState<MarketQuoteItem[]>(() => getCachedMarkets().crypto);
  const [stockQuotes, setStockQuotes] = useState<MarketQuoteItem[]>(() => getCachedMarkets().stocks);
  const [calendarEvents, setCalendarEvents] = useState<ApiCalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(() => Date.now());
  const [activeReaderArticle, setActiveReaderArticle] = useState<RssArticle | null>(null);

  const refreshRss = useCallback(
    async (force = false) => {
      const items = await fetchResilientRssFeed(force, region.rssRegion);
      if (items.length > 0) {
        setArticles(items);
        setLastUpdatedAt(Date.now());
      }
    },
    [region.rssRegion],
  );

  const refreshMarkets = useCallback(async (force = false) => {
    const [crypto, stocks] = await Promise.all([
      fetchLiveCryptoQuotes(force),
      fetchLiveStockQuotes(force),
    ]);
    if (crypto.length > 0) setCryptoQuotes(crypto);
    if (stocks.length > 0) setStockQuotes(stocks);
    setLastUpdatedAt(Date.now());
  }, []);

  const refreshEvents = useCallback(async () => {
    if (!isApiConfigured()) return;
    const evts = await fetchApiEvents();
    if (evts) {
      setCalendarEvents(
        evts.map((ev) => ({
          ...ev,
          title: cleanDisplayText(ev.title, 140),
          description: cleanDisplayText(ev.description, 240),
        })),
      );
    }
  }, []);

  const refreshAll = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        await Promise.all([refreshRss(force), refreshMarkets(force), refreshEvents()]);
      } finally {
        setLoading(false);
      }
    },
    [refreshRss, refreshMarkets, refreshEvents],
  );

  // Initial hydration + RSS every 5m + Markets every 5m (re-hydrates cleanly on region flip)
  useEffect(() => {
    void refreshAll(false);
    const rssTimer = window.setInterval(() => void refreshRss(true), 5 * 60_000);
    const marketsTimer = window.setInterval(() => void refreshMarkets(true), 5 * 60_000);
    return () => {
      window.clearInterval(rssTimer);
      window.clearInterval(marketsTimer);
    };
  }, [refreshAll, refreshRss, refreshMarkets]);

  const newsArticles = useMemo(() => {
    const filtered = articles.filter(
      (a) => a.topicId === 'economy' || a.topicId === 'invest_tech' || a.topicId === 'parasha_barmitzvah',
    );
    return filtered.length > 0 ? filtered : articles;
  }, [articles]);

  const cultureArticles = useMemo(() => {
    const filtered = articles.filter(
      (a) =>
        a.topicId === 'music_celebs' ||
        a.topicId === 'tabloids' ||
        a.topicId === 'unboxing_influencers',
    );
    return filtered.length > 0 ? filtered : articles;
  }, [articles]);

  const openArticleReader = useCallback((article: RssArticle) => {
    setActiveReaderArticle(article);
  }, []);

  const closeArticleReader = useCallback(() => {
    setActiveReaderArticle(null);
  }, []);

  const value = useMemo<DataFeedContextValue>(
    () => ({
      articles,
      newsArticles,
      cultureArticles,
      cryptoQuotes,
      stockQuotes,
      calendarEvents,
      loading,
      lastUpdatedAt,
      activeReaderArticle,
      openArticleReader,
      closeArticleReader,
      refreshAll,
    }),
    [
      articles,
      newsArticles,
      cultureArticles,
      cryptoQuotes,
      stockQuotes,
      calendarEvents,
      loading,
      lastUpdatedAt,
      activeReaderArticle,
      openArticleReader,
      closeArticleReader,
      refreshAll,
    ],
  );

  return <DataFeedContext.Provider value={value}>{children}</DataFeedContext.Provider>;
}

export function useDataFeedContext(): DataFeedContextValue {
  const ctx = useContext(DataFeedContext);
  if (!ctx) {
    throw new Error('useDataFeedContext must be used inside DataFeedProvider');
  }
  return ctx;
}
