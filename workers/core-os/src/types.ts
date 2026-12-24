// CoreOS shared types (aligned with src/lib/coreOsClient.ts, src/hooks/useLivingProfile.ts, src/hooks/useMaslowSocialCircle.ts)

declare global {
  interface Env {
    CLOUDFLARE_WORKER_SECRET?: string;
  }
}

export type CoreOsPersonaId = 'noa' | 'omer' | 'daniel' | 'maya';
export type MaslowStage = 1 | 2 | 3 | 4 | 5;
export type AffiliateSlot = 'passport' | 'deals' | 'digest';

export interface CoreOsPersona {
  id: CoreOsPersonaId;
  nameHe: string;
  gender: 'f' | 'm';
  cityHe: string;
  roleHe: string;
  unlockStage: MaslowStage;
  inviteReasonHe: string;
}

export interface SiteCartridge {
  siteId: string;
  countryCode: string;
  locale: string;
  dir: 'rtl' | 'ltr';
  timezone: string;
  currency: string;
  affiliatesKey: string;
  reactionsKey: string;
  personas: CoreOsPersona[];
}

export type CoreOsEventType =
  | 'post_seen'
  | 'profile_viewed'
  | 'group_joined'
  | 'poll_voted'
  | 'track_shared'
  | 'chat_message';

export interface CoreOsOutboundEvent {
  eventId: string;
  sessionId: string;
  userId?: string;
  type: CoreOsEventType;
  payload: Record<string, unknown>;
  timestamp: number;
  localHour: number;
}

export type CoreOsIncomingEvent =
  | {
      type: 'persona_typing';
      personaId: CoreOsPersonaId;
      displayNameHe?: string;
      gender?: 'f' | 'm';
      durationMs?: number;
    }
  | {
      type: 'persona_message';
      id?: string;
      personaId: CoreOsPersonaId;
      text: string;
      createdAtMs?: number;
    }
  | {
      type: 'voice_note';
      id?: string;
      personaId: CoreOsPersonaId;
      text?: string;
      spokenText: string;
      audioUrl?: string;
      durationLabel?: string;
      createdAtMs?: number;
    }
  | {
      type: 'friend_request';
      personaId: CoreOsPersonaId;
      sharedPostTitle?: string;
      sharedGroupTitle?: string;
      reasonHe?: string;
    }
  | {
      type: 'native_offer';
      slot: AffiliateSlot;
      id: string;
      titleHe: string;
      subtitleHe?: string;
      ctaHe?: string;
      url: string;
      badgeHe?: string;
      isPartner: true;
      cooldownHours?: number;
      matchedReasonHe?: string;
    };

export interface AffiliateOffer {
  id: string;
  titleHe: string;
  subtitleHe: string;
  ctaHe: string;
  domain: string;
  destinationCountry?: string;
  semanticTerms: string[];
  slots: AffiliateSlot[];
  cooldownHours: number;
  cooldownMinutes?: number;
  url: string;
  badgeHe: string;
  isPartner: true;
}

export interface LivingMemoryFact {
  id: string;
  category: string;
  labelHe: string;
  snippet: string;
  confidence: number;
  updatedAt: number;
}

export interface WeatherCityPoint {
  id: string;
  nameHe: string;
  nameEn: string;
  continent: 'Israel' | 'Europe' | 'Asia' | 'North America' | 'South America' | 'Oceania';
  tempC: number;
  feelsLikeC: number;
  windKmh: number;
  weatherCode: number;
  conditionHe: string;
  hazardHe: string | null;
}

export interface WeatherSnapshot {
  siteId: string;
  lastUpdated: string;
  local: WeatherCityPoint[];
  globalByContinent: Record<string, WeatherCityPoint[]>;
  hazards: Array<{ cityHe: string; severity: 'advisory' | 'warning'; messageHe: string }>;
}

export interface MarketsSnapshot {
  siteId: string;
  lastUpdated: string;
  fx: Array<{ pair: string; nameHe: string; rate: number; changePct24h: number }>;
  stocks: Array<{ symbol: string; nameHe: string; price: number; currency: string; changePct24h: number }>;
  metals: Array<{ symbol: string; nameHe: string; priceUsd: number; unit: string; changePct24h: number }>;
  crypto: Array<{ symbol: string; nameHe: string; priceUsd: number; changePct24h: number }>;
  fuelIsrael: { octane95IlsPerLiter: number; selfServiceNoteHe: string; updatedMonth: string };
}

export interface FlightDestinationInfo {
  country: 'israel' | 'thailand' | 'europe' | 'japan' | 'usa' | 'latam';
  labelHe: string;
  hubs: string[];
  avgFlightHoursFromTlv: number;
  estRoundTripUsd: number;
  bestSeasonHe: string;
  highlightsHe: string[];
  statusNoteHe: string;
}

export interface FlightsSnapshot {
  siteId: string;
  lastUpdated: string;
  destinations: Record<string, FlightDestinationInfo>;
}

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
  discussionStarterHe?: string;
}

export interface NewsSnapshot {
  siteId: string;
  lastUpdated: string;
  items: NewsItem[];
}

export interface MediaQueueItem {
  id: string;
  provider: 'youtube' | 'radio1075' | 'spotify' | 'somafm';
  kind: 'megamix' | 'live_radio' | 'chillout' | 'standup_podcast' | 'fallback_stream';
  titleHe: string;
  subtitleHe: string;
  url: string;
  embedUrl: string | null;
  streamUrl?: string;
  healthy: boolean;
  checkedAt: string;
}

export interface MediaQueueSnapshot {
  siteId: string;
  lastUpdated: string;
  primaryLane: MediaQueueItem[];
  quarantinedIds: string[];
  fallbackStream: MediaQueueItem;
}

export interface DailyDigestSnapshot {
  siteId: string;
  edition: 'morning' | 'evening';
  lastUpdated: string;
  headlineHe: string;
  greetingHe: string;
  weatherSummaryHe: string;
  marketsSummaryHe: string;
  bullets: Array<{
    id: string;
    headlineHe: string;
    summaryHe: string;
    subsite?: string;
    sourceLabelHe?: string;
  }>;
}

export interface AggregationWorkflowParams {
  siteId?: string;
  edition?: 'refresh' | 'morning' | 'evening' | 'full';
}
