-- Migration 0001_core_os.sql: Shared public groups, community threads, 2-choice micro-polls, anonymous partner clicks, and AI daily credit tracking
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS public_groups (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  title_he TEXT NOT NULL,
  category TEXT NOT NULL,
  description_he TEXT NOT NULL,
  member_count INTEGER NOT NULL DEFAULT 120,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_public_groups_site_slug ON public_groups(site_id, slug);

CREATE TABLE IF NOT EXISTS community_threads (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_city TEXT NOT NULL,
  title_he TEXT NOT NULL,
  body_he TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  replies_json TEXT NOT NULL DEFAULT '[]',
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_community_threads_site_group_created ON community_threads(site_id, group_id, created_at DESC);

CREATE TABLE IF NOT EXISTS micro_polls (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  question_he TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  votes_a INTEGER NOT NULL DEFAULT 12,
  votes_b INTEGER NOT NULL DEFAULT 9,
  source_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_micro_polls_site_created ON micro_polls(site_id, created_at DESC);

CREATE TABLE IF NOT EXISTS partner_clicks (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  offer_id TEXT NOT NULL,
  slot TEXT NOT NULL DEFAULT 'direct',
  country TEXT NOT NULL DEFAULT 'IL',
  referrer_domain TEXT NOT NULL DEFAULT '',
  clicked_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_clicks_site_offer_ts ON partner_clicks(site_id, offer_id, clicked_at DESC);

CREATE TABLE IF NOT EXISTS core_ai_daily_credits (
  usage_date TEXT NOT NULL,
  scope_id TEXT NOT NULL,
  calls_count INTEGER NOT NULL DEFAULT 0,
  est_tokens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (usage_date, scope_id)
);
CREATE INDEX IF NOT EXISTS idx_core_ai_daily_credits_date ON core_ai_daily_credits(usage_date);

-- Seed 6 public interest groups for chatfxp.com
INSERT OR IGNORE INTO public_groups (id, site_id, slug, title_he, category, description_he, member_count) VALUES
  ('grp-nightlife', 'chatfxp.com', 'nightlife', 'חיי לילה ומוזיקה', 'nightlife', 'ליינים, מסיבות, סטים של DJ ואיפה כדאי לצאת הערב בישראל ובתאילנד', 418),
  ('grp-dating', 'chatfxp.com', 'dating', 'היכרויות וזוגיות', 'dating', 'שיחות פתוחות על דייטים, חיבורים אמיתיים ועצות מהקהילה בלי פוזה', 524),
  ('grp-tech', 'chatfxp.com', 'tech_ai', 'טכנולוגיה והייטק', 'tech', 'חומרה, גיימינג, סטארטאפים וכלים חדשים שמקלים על היום-יום', 612),
  ('grp-parasha', 'chatfxp.com', 'religious_parasha', 'מסורת ופרשת השבוע', 'tradition', 'פרשת השבוע, זמני שבת, פסוק יומי ושיח מכבד ומחבר', 289),
  ('grp-travel', 'chatfxp.com', 'travel', 'דרכון גלובלי וטיולים', 'travel', 'טיסות, תאילנד, אירופה, יפן, ארה״ב ודרום אמריקה — טיפים ממטיילים בשטח', 476),
  ('grp-deals', 'chatfxp.com', 'deals', 'דילים והטבות חכמות', 'deals', 'שיתוף מבצעים שווים, ציוד לבית, כושר, בריאות וטכנולוגיה', 351);

-- Seed realistic non-friend community threads across all 6 groups
INSERT OR IGNORE INTO community_threads (id, site_id, group_id, author_name, author_city, title_he, body_he, source_url, replies_json, likes_count) VALUES
  ('thr-nightlife-1', 'chatfxp.com', 'grp-nightlife', 'רועי שפירא', 'תל אביב', 'איפה יש סאונד באמת נקי בחמישי הקרוב בלי תור של שעה?', 'מחפש מקום עם סט אפרו-האוס או טכנו מלודי, עדיפות לגג פתוח או חצר. מה מומלץ השבוע?', '', '[{"id":"r1","author":"ליאור כ.","city":"רמת גן","text":"הגג בנחלת בנימין היה מושלם בשבוע שעבר, כניסה חלקה לפני 23:00.","createdAt":"2026-12-24T07:20:00.000Z"},{"id":"r2","author":"שירן מ.","city":"תל אביב","text":"מצטרפת להמלצה! גם הסט של 107.5 FM בשישי צהריים אש לחימום.","createdAt":"2026-12-24T07:45:00.000Z"}]', 19),
  ('thr-dating-1', 'chatfxp.com', 'grp-dating', 'מיכל אברהמי', 'חיפה', 'דייט ראשון: קפה קליל על הטיילת או בר יין בערב?', 'בזמן האחרון מרגישה שקפה של אחה״צ מוריד לחץ ונותן לשיחה לזרום הרבה יותר טבעי. מה דעתכם?', '', '[{"id":"r3","author":"איתי ד.","city":"חיפה","text":"לגמרי קפה או הליכה קצרה — תוך 20 דקות יודעים אם יש וייב אמיתי.","createdAt":"2026-12-24T08:05:00.000Z"}]', 27),
  ('thr-tech-1', 'chatfxp.com', 'grp-tech', 'גיא מזרחי', 'הרצליה', 'לפטופ לעבודה ולימודים ב-2026: 16GB RAM עדיין מספיק או חובה 32GB?', 'עובד עם הרבה טאבים, זום וקוד פתוח במקביל. שווה להוסיף עוד קצת בשביל שקט ל-4 שנים?', '', '[{"id":"r4","author":"נדב ל.","city":"תל אביב","text":"אם התקציב מאפשר, 32GB זה ההבדל בין מחשב חלק למחשב שמתחיל להיחנק אחרי שנה.","createdAt":"2026-12-24T06:50:00.000Z"}]', 31),
  ('thr-parasha-1', 'chatfxp.com', 'grp-parasha', 'יוסף חדד', 'ירושלים', 'רעיון קצר לפרשת השבוע לשולחן שבת — מה הכי נגע בכם השנה?', 'תמיד כיף לשמוע זווית אנושית ופרקטית שאפשר לקחת לשבוע החדש. שתפו משפט אחד שעשה לכם טוב.', '', '[{"id":"r5","author":"תמר ר.","city":"מודיעין","text":"הדגש על להקשיב קודם כל לאדם שמולך לפני שממהרים לשפוט — רלוונטי היום יותר מתמיד.","createdAt":"2026-12-24T08:15:00.000Z"}]', 22),
  ('thr-travel-1', 'chatfxp.com', 'grp-travel', 'אלינור גולן', 'נתניה', 'תאילנד בינואר: צ׳אנג מאי + קופנגן או להוסיף גם בנגקוק בסוף?', 'נוחתת ל-3 שבועות ורוצה שילוב של טבע, קפה טוב וחופים בלי לרוץ כל יומיים לשדה תעופה.', '', '[{"id":"r6","author":"אופיר ב.","city":"ראשון לציון","text":"תשאירי לפחות יומיים בבנגקוק בסוף לקניות ולאוכל רחוב — הכי רגוע לפני הטיסה חזרה.","createdAt":"2026-12-24T07:10:00.000Z"}]', 34),
  ('thr-deals-1', 'chatfxp.com', 'grp-deals', 'דנה קליין', 'פתח תקווה', 'מצאתם משלוח משתלם לויטמינים ומגנזיום לפני שבת?', 'בודקת מה הכי משתלם השבוע מבחינת עלות משלוח מהיר לישראל וזמן הגעה.', '', '[{"id":"r7","author":"אסף ה.","city":"כפר סבא","text":"סל משותף מעל הסף של משלוח חינם חוסך המון, במיוחד על מגנזיום ואומגה 3.","createdAt":"2026-12-24T07:55:00.000Z"}]', 16);

-- Seed 4 opinionated 2-choice Hebrew micro-polls
INSERT OR IGNORE INTO micro_polls (id, site_id, group_id, question_he, option_a, option_b, votes_a, votes_b) VALUES
  ('poll-coffee-1', 'chatfxp.com', 'grp-deals', 'איך פותחים בוקר אמיתי?', 'אספרסו קצר וחזק', 'קפה קר גדול עם חלב שיבולת', 48, 39),
  ('poll-weekend-1', 'chatfxp.com', 'grp-nightlife', 'שישי בערב המושלם שלך:', 'מגה-מיקס ורחבה עד הבוקר', 'ארוחה טובה ושיחה ארוכה בבית', 34, 52),
  ('poll-travel-1', 'chatfxp.com', 'grp-travel', 'היעד הבא בדרכון הגלובלי:', 'חופים ואננס בתאילנד', 'ראמן וניאון בטוקיו', 61, 44),
  ('poll-work-1', 'chatfxp.com', 'grp-tech', 'עבודה היברידית — מה מנצח?', 'מהבית בפיג׳מה עם פלייליסט', 'משרד עם צוות וקפה ליד', 57, 26);
