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

export type CompanionId =
  | 'dog'
  | 'cat'
  | 'bird'
  | 'capybara'
  | 'fox'
  | 'red_panda'
  | 'pigeon'
  | 'owl'
  | 'bat'
  | 'hamster';

export type CompanionActionId = 'pet' | 'throw_ball' | 'throw_mango';

export interface CompanionSpec {
  id: CompanionId;
  shortLabelHe: string;
  nameHe: string;
  emoji: string;
  movementStyle: 'walk' | 'fly' | 'glide' | 'scurry';
  isAerial: boolean;
  isLegacy: boolean;
  assetUrl: string;
  supportedActions: readonly CompanionActionId[];
  palette: {
    bgFrom: string;
    bgTo: string;
    accent: string;
  };
}

export interface CompanionLevelInfo {
  totalXp: number;
  level: number;
  xpInLevel: number;
  xpPerLevel: number;
  xpToNextLevel: number;
  progressPct: number;
}

export interface CompanionInteractionStats {
  pet: number;
  throw_ball: number;
  throw_mango: number;
}

export interface CompanionUserState {
  companionId: CompanionId;
  petId: CompanionId;
  companion: CompanionSpec;
  xp: number;
  totalXp: number;
  level: number;
  levelInfo: CompanionLevelInfo;
  combo: number;
  lastCatchAtMs: number;
  quietMode: boolean;
  petVisible: boolean;
  interactions: CompanionInteractionStats;
  lastAction: CompanionActionId | null;
  lastInteractionAt: string | null;
  createdAt: string;
  updatedAt: string;
}

