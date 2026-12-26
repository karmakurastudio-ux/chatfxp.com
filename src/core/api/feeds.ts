import {
  fetchApiBootstrap,
  fetchApiEvents,
  fetchApiFeeds,
  fetchApiMarkets,
  type ApiCalendarEvent,
  type ApiFeedItem,
  type ApiMarketQuote,
} from '../../services/apiClient';
import { cleanDisplayText, cleanDisplayUrl } from '../text/cleanDisplayText';
import { getJson } from './client';

export type { ApiCalendarEvent, ApiFeedItem, ApiMarketQuote };

export async function getCleanFeeds(region: 'il' | 'global' = 'il'): Promise<ApiFeedItem[] | null> {
  const raw = await fetchApiFeeds(region);
  if (!raw) return null;
  return raw.map((item) => ({
    ...item,
    title: cleanDisplayText(item.title, 200),
    summary: cleanDisplayText(item.summary, 280),
    source: cleanDisplayText(item.source, 80),
    category: cleanDisplayText(item.category, 80),
    link: cleanDisplayUrl(item.link),
  }));
}

export async function getMarketsSnapshot(): Promise<{
  crypto: ApiMarketQuote[];
  stocks: ApiMarketQuote[];
} | null> {
  return fetchApiMarkets();
}

export async function getBootstrapBundle(city: string, country = 'IL') {
  const res = await fetchApiBootstrap(city, country);
  if (!res) return null;
  return {
    ...res,
    events: res.events.map((ev) => ({
      ...ev,
      title: cleanDisplayText(ev.title, 140),
      description: cleanDisplayText(ev.description, 240),
    })),
  };
}

export async function getCalendarEvents(city?: string): Promise<ApiCalendarEvent[] | null> {
  const events = await fetchApiEvents(city);
  if (!events) return null;
  return events.map((ev) => ({
    ...ev,
    title: cleanDisplayText(ev.title, 140),
    description: cleanDisplayText(ev.description, 240),
  }));
}

export async function getLocationContext() {
  return getJson<{
    ok: boolean;
    location?: {
      countryCode: string;
      countryNameHe: string;
      city: string | null;
      displayLabel: string;
      precision: 'city' | 'country';
      cityAccurate: boolean;
      timezone: string;
      coords?: { lat: number; lng: number } | null;
    };
    weather?: {
      current: { tempC: number; conditionHe: string; code: number };
      daily: Array<{ date: string; minC: number; maxC: number; code: number }>;
    };
    holidays?: {
      nextHebrew: { nameHe: string; dateIso: string; daysUntil: number } | null;
      nextLocal: { name: string; dateIso: string; daysUntil: number } | null;
    };
  }>('/api/location/context');
}
