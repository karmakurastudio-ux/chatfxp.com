-- Seed realistic Hebrew starter dataset for chatfxp.com (idempotent INSERT OR IGNORE)

INSERT OR IGNORE INTO users (id, email, display_name, role, city, country, avatar_url, bio, interests_json, created_at) VALUES
  ('admin-founder', 'founder@chatfxp.com', 'דן המייסד', 'admin', 'תל אביב-יפו', 'IL', '', 'מייסד פורטל הקהילות chatfxp.com — בונה קהילות בעברית.', '["טכנולוגיה","קהילה","מוזיקה"]', datetime('now', '-30 days')),
  ('editor-noa', 'noa.editor@chatfxp.com', 'נועה עורכת תוכן', 'editor', 'חיפה', 'IL', '', 'עורכת תרבות, במה וספרות ב-chatfxp.', '["תרבות","במה","טיולים"]', datetime('now', '-25 days')),
  ('editor-omer', 'omer.editor@chatfxp.com', 'עומר עורך טק', 'editor', 'הרצליה', 'IL', '', 'מוביל מתחם סקטור 51, חומרה ובינה מלאכותית.', '["חומרה","AI","גיימינג"]', datetime('now', '-20 days')),
  ('user-maya', 'maya@example.com', 'מאיה כהן', 'user', 'תל אביב-יפו', 'IL', '', 'אוהבת הופעות חיות, קפה קר וים בשקיעה.', '["חיי לילה","מוזיקה","טיולים"]', datetime('now', '-12 days')),
  ('user-itai', 'itai@example.com', 'איתי לוי', 'user', 'ירושלים', 'IL', '', 'סטודנט למדעי המחשב וחובב ריצה וטיולים.', '["פורומים","לימודים","טכנולוגיה"]', datetime('now', '-8 days')),
  ('user-shira', 'shira@example.com', 'שירה אברהם', 'user', 'באר שבע', 'IL', '', 'כותבת שירה קצרה ומחפשת שותפים לטיול בתאילנד.', '["במה","שותפים","צילום"]', datetime('now', '-5 days'));

INSERT OR IGNORE INTO posts (id, author_id, vertical, category, city, country, title, body, media_url, post_type, poll_options_json, reactions_count, comments_count, created_at) VALUES
  ('post-seed-1', 'editor-omer', 'forum', 'טכנולוגיה וגיימינג', 'תל אביב-יפו', 'IL',
   'איזה מחשב נייד הכי משתלם לסטודנטים ב-2026 בתקציב של עד 4,500 ₪?',
   'אוספים המלצות אמיתיות מהקהילה על סוללה, משקל וביצועים לתכנות ועריכה קלה. מה קניתם והאם אתם מרוצים?',
   '', 'text', '[]', 24, 2, datetime('now', '-3 hours')),
  ('post-seed-2', 'user-maya', 'nightlife', 'מסיבות ומועדונים', 'תל אביב-יפו', 'IL',
   'ליין גגות והופעות חיות לסוף השבוע הקרוב — איפה הווייב הכי טוב?',
   'מתארגנים חבורה של 6 חברים לערב חמישי באזור רוטשילד ונחלת בנימין. יש המלצה למקום עם DJ מעולה ובלי עומס מטורף?',
   '', 'text', '[]', 19, 1, datetime('now', '-5 hours')),
  ('post-seed-3', 'editor-noa', 'stage', 'שירה', 'חיפה', 'IL',
   'קפה מול הים של בת גלים — שיר קצר שכתבתי הבוקר',
   'בין גל שנשבר לשקט של שבע בבוקר, העיר מתעוררת לאט בריח של הל ומלח ים. אשמח למשוב כנה מהכותבים כאן.',
   '', 'literature', '[]', 31, 1, datetime('now', '-8 hours')),
  ('post-seed-4', 'user-itai', 'ask', 'קריירה וצבא', 'ירושלים', 'IL',
   'מתלבט בין משרת סטודנט בהייטק לבין להשקיע בסמסטר האחרון — מה הייתם עושים?',
   'קיבלתי הצעה ל-50% משרה בצוות פיתוח, אבל נשארו לי שני קורסי חובה כבדים. הצביעו בסקר וספרו מניסיון!',
   '', 'poll', '["לקחת את המשרה ולפרוס סמסטר","לסיים את התואר מהר ונקי","לבקש תחילת עבודה אחרי הבחינות"]', 15, 0, datetime('now', '-11 hours')),
  ('post-seed-5', 'user-shira', 'partners', 'תאילנד והמזרח', 'באר שבע', 'IL',
   'מחפשת שותפים לטיול של שלושה שבועות בצפון תאילנד והאיים בחודש הבא',
   'מסלול רגוע שמשלב צ׳אנג מאי, קופנגן ואוכל רחוב מעולה. מי שבעניין מוזמן לכתוב כאן או לשלוח הודעה פרטית.',
   '', 'text', '[]', 27, 0, datetime('now', '-16 hours')),
  ('post-seed-6', 'editor-omer', 'sector51', 'חומרה ו-AI', 'הרצליה', 'IL',
   'הרצת מודלי Llama לוקאליים על כרטיס מסך 12GB — מדריך מהיר והשוואת מהירויות',
   'בדקנו קוונטיזציה Q4 מול FP8 עם שימוש בזיכרון GPU מינימלי. התוצאות מפתיעות במיוחד לעברית.',
   '', 'text', '[]', 42, 0, datetime('now', '-22 hours')),
  ('post-seed-7', 'admin-founder', 'marketplace', 'אלקטרוניקה', 'תל אביב-יפו', 'IL',
   'אוזניות אולפן במצב חדש + כרטיס קול USB למכירה בתל אביב',
   'שמורות בקופסה המקורית, שימוש ביתי בלבד. איסוף ממרכז תל אביב או משלוח בארץ.',
   '', 'text', '[]', 9, 0, datetime('now', '-1 days')),
  ('post-seed-8', 'user-maya', 'tips', 'טיפים יומיים', 'תל אביב-יפו', 'IL',
   'טיפ קטן שחוסך מאות שקלים בשנה על הזמנות טיסות ומלונות',
   'תמיד השוו מחיר בדפדפן אנונימי מול אתר חברת התעופה ישירות ובדקו התראות ירידת מחיר שבועיים מראש.',
   '', 'text', '[]', 36, 0, datetime('now', '-2 days'));

INSERT OR IGNORE INTO comments (id, post_id, parent_id, author_id, body, is_anonymous, created_at) VALUES
  ('cmt-seed-1', 'post-seed-1', NULL, 'user-itai', 'ממליץ מאוד על ThinkPad סדרה E או MacBook Air M2 מחודש — סוללה שמחזיקה יום לימודים שלם.', 0, datetime('now', '-2 hours')),
  ('cmt-seed-2', 'post-seed-1', 'cmt-seed-1', 'editor-omer', 'מצטרף להמלצה! במיוחד אם בוחרים 16GB RAM מינימום.', 0, datetime('now', '-1 hours')),
  ('cmt-seed-3', 'post-seed-2', NULL, 'user-shira', 'הגג בנחלה ממש מפתיע בחמישי מוקדם, כדאי להגיע לפני 22:00.', 0, datetime('now', '-4 hours')),
  ('cmt-seed-4', 'post-seed-3', NULL, 'admin-founder', 'כתיבה נקייה ומלאת אווירה — ממש מרגישים את הרוח של חיפה!', 0, datetime('now', '-6 hours'));

INSERT OR IGNORE INTO calendar_events (id, title, description, city, country, event_date, hebrew_date, category, created_by) VALUES
  ('evt-seed-1', 'מפגש קהילת הייטק ו-AI על הגג', 'נטוורקינג פתוח, הרצאות בזק על Cloudflare Workers ומוזיקה חיה.', 'תל אביב-יפו', 'IL', date('now', '+2 days'), 'י״ד טבת', 'tech', 'editor-omer'),
  ('evt-seed-2', 'ערב במה פתוחה — שירה ומוזיקה אקוסטית', 'יוצרים מהקהילה עולים ל-5 דקות על הבמה בחיפה.', 'חיפה', 'IL', date('now', '+5 days'), 'י״ז טבת', 'culture', 'editor-noa'),
  ('evt-seed-3', 'טיול זריחה משותף למדבר יהודה', 'יציאה משותפת מתל אביב וירושלים לקהילת השותפים.', 'ירושלים', 'IL', date('now', '+9 days'), 'כ״א טבת', 'travel', 'user-shira');

INSERT OR IGNORE INTO content_tasks (id, campaign_title, title, vertical, format, due_date, brief, assignee_id, status, draft_content, created_by) VALUES
  ('task-seed-1', 'קמפיין פתיחת שבוע בקהילה', 'דיון פתיחת שבוע: מה היעד הכי חשוב שלך השבוע?', 'forum', 'post', date('now', '+1 days'),
   'פוסט קליל ומעודד השתתפות בעברית לפתיחת השבוע בפורום הכללי.', 'editor-noa', 'in_progress', '', 'admin-founder'),
  ('task-seed-2', 'סדרת טק ו-AI בחינם', 'סקר קהילה: באיזה כלי AI אתם משתמשים הכי הרבה ללימודים?', 'ask', 'poll', date('now', '+3 days'),
   'סקר קצר עם 4 אפשרויות הצבעה והזמנה לשתף טיפים בתגובות.', 'editor-omer', 'todo', '', 'admin-founder'),
  ('task-seed-3', 'סופ״ש תרבות ולילה', 'מדריך 5 מקומות חמים לשישי בצהריים בתל אביב וחיפה', 'nightlife', 'article', date('now', '+4 days'),
   'כתבה קצרה עם המלצות גולשים לאווירה טובה ומוזיקה.', 'editor-noa', 'review', '', 'editor-noa');
