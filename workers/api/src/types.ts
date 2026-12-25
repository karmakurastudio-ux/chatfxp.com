// Augments wrangler-generated Env with runtime secrets (never stored in wrangler.jsonc)
declare global {
  interface Env {
    SESSION_SECRET?: string;
    TURNSTILE_SECRET_KEY?: string;
    GOOGLE_PLACES_API_KEY?: string;
  }
}

export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
  displayName: string;
  username?: string;
  dob?: string;
  alt_nickname?: string;
  use_alt_nickname_default?: boolean;
  auth_provider?: 'google' | 'email_otp';
  role: 'user' | 'editor' | 'admin';
  city: string;
  country: string;
  avatarUrl: string;
  bio: string;
  interests: string[];
  created_at?: string;
  updated_at?: string;
  is_active?: boolean;
  onboarding_completed?: boolean;
  preferred_topics?: string[];
  authMethod: 'session' | 'access_jwt' | 'firebase_jwt' | 'dev_fallback';
}

export interface FeedSnapshotItem {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
}

export interface FeedSnapshot {
  region: 'il' | 'global';
  updatedAt: string;
  items: FeedSnapshotItem[];
}

export interface MarketQuote {
  id: string;
  symbol: string;
  nameHe: string;
  price: number;
  currency: 'USD' | 'ILS' | 'PTS';
  changePct24h: number;
  changePct?: number;
  source?: string;
  kind: 'crypto' | 'stock';
  updatedAt: number;
}

export interface MarketsSnapshot {
  updatedAt: string;
  quotes?: MarketQuote[];
  items?: MarketQuote[];
  crypto: MarketQuote[];
  stocks: MarketQuote[];
  headlines: FeedSnapshotItem[];
}

export interface AiQuotaSnapshot {
  usageDate: string;
  globalUsed: number;
  globalLimit: number;
  globalRemaining: number;
  userUsed: number;
  userLimit: number;
  userRemaining: number;
  heavyUsed: number;
  heavyLimit: number;
  heavyRemaining: number;
  resetUtc: string;
}

export interface ContentTaskRow {
  id: string;
  campaign_title: string;
  title: string;
  vertical: string;
  format: 'post' | 'reel' | 'poll' | 'article' | 'tags';
  due_date: string;
  brief: string;
  assignee_id: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  draft_content: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
