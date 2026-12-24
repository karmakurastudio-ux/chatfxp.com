import { useCallback, useEffect, useState } from 'react';

export type PortalLanguageId = 'he' | 'en' | 'ar' | 'ru' | 'th' | 'es';

export interface PortalLanguageMeta {
  id: PortalLanguageId;
  nativeLabel: string;
  htmlLang: string;
  dir: 'rtl' | 'ltr';
}

export const PORTAL_LANGUAGES: readonly PortalLanguageMeta[] = [
  { id: 'he', nativeLabel: 'עברית (ישראל)', htmlLang: 'he-IL', dir: 'rtl' },
  { id: 'en', nativeLabel: 'English (UK)', htmlLang: 'en-GB', dir: 'ltr' },
  { id: 'ar', nativeLabel: 'العربية', htmlLang: 'ar', dir: 'rtl' },
  { id: 'ru', nativeLabel: 'Русский', htmlLang: 'ru', dir: 'ltr' },
  { id: 'th', nativeLabel: 'ภาษาไทย', htmlLang: 'th', dir: 'ltr' },
  { id: 'es', nativeLabel: 'Español', htmlLang: 'es', dir: 'ltr' },
];

export interface AuthTranslationDict {
  membersOnly: string;
  loggedInOnPhone: string;
  qrGenerating: string;
  qrApproved: string;
  qrScannedBanner: string;
  qrCancelled: string;
  qrReload: string;
  qrInstructions: string;
  qrCopyCode: string;
  qrCopiedCode: string;
  qrCopyLink: string;
  qrCopiedLink: string;
  qrRegenerate: string;
  qrExpiresIn: string;
  qrPollingStatus: string;
  valueLine: string;
  signInTitle: string;
  signUpTitle: string;
  otpTitle: string;
  continueWithGoogle: string;
  connectingGoogle: string;
  popupBlockedFallback: string;
  orDivider: string;
  displayNamePlaceholder: string;
  displayNameOptionalPlaceholder: string;
  emailPlaceholder: string;
  passwordPlaceholder: string;
  showPassword: string;
  hidePassword: string;
  ageGroup: string;
  termsCheckbox: string;
  signInBtn: string;
  signUpBtn: string;
  forgotPassword: string;
  emailOtpBtn: string;
  createAccountBtn: string;
  alreadyHaveAccountBtn: string;
  sendOtpBtn: string;
  sendingOtpBtn: string;
  backToSignIn: string;
  changeEmail: string;
  previewCodeLabel: string;
  verifyOtpBtn: string;
  resendCode: string;
  resendCooldownPrefix: string;
  back: string;
  brandSignature: string;
  topSignIn: string;
  topSignUp: string;
  // Validation & feedback
  errInvalidEmail: string;
  errShortPassword: string;
  errAcceptTerms: string;
  errSignInFailed: string;
  errEnterEmailForReset: string;
  errOtpSendFailed: string;
  errOtpInvalidCode: string;
  errOtpEnter6Digits: string;
  statusVerificationSent: string;
  statusOtpSent: string;
  // Legal & Footer
  footerSignUp: string;
  footerSignIn: string;
  footerOtp: string;
  footerGoogle: string;
  footerTerms: string;
  footerPrivacy: string;
  footerHelpDomain: string;
  footerCookies: string;
  footerDmca: string;
  footerDeleteAccount: string;
  closeLabel: string;
  gotItBtn: string;
  // Legal modal titles & body
  legalTermsTitle: string;
  legalTermsBody: string;
  legalAiDisclaimer: string;
  legalPrivacyTitle: string;
  legalPrivacyBody: string;
  legalHelpTitle: string;
  legalHelpBody: string;
  legalCookiesTitle: string;
  legalCookiesBody: string;
  legalDmcaTitle: string;
  legalDmcaBody: string;
  legalDeleteTitle: string;
  legalDeleteBody: string;
  legalDeleteEmailPlaceholder: string;
  legalDeleteSubmit: string;
  legalDeleteSubmitted: string;
}

const HE_DICT: AuthTranslationDict = {
  membersOnly: 'קהילה פרטית · כניסה לחברים בלבד',
  loggedInOnPhone: 'מחוברים כבר בטלפון?',
  qrGenerating: 'מייצר קוד QR מאובטח...',
  qrApproved: 'אושר! מתחבר...',
  qrScannedBanner: 'הטלפון סרק את הקוד! לחץ ״אשר כניסה למחשב״ בטלפון.',
  qrCancelled: 'הבקשה בוטלה בטלפון. מייצר קוד חדש...',
  qrReload: 'טען קוד QR מחדש',
  qrInstructions: 'סרקו את קוד ה-QR במצלמת הטלפון או העתיקו את קוד ההתאמה כדי להתחבר מיידית.',
  qrCopyCode: 'העתק קוד',
  qrCopiedCode: 'הקוד הועתק!',
  qrCopyLink: 'העתק קישור',
  qrCopiedLink: 'הקישור הועתק!',
  qrRegenerate: 'צור קוד חדש',
  qrExpiresIn: 'תוקף הקוד:',
  qrPollingStatus: 'ממתין לאישור מהטלפון...',
  valueLine: 'פורומים · צ׳אט חי · במה ויצירה · היכרויות · חיי לילה · טיולים',
  signInTitle: 'התחברות ל-chatfxp',
  signUpTitle: 'יצירת חשבון חדש ב-chatfxp',
  otpTitle: 'כניסה עם קוד חד-פעמי למייל',
  continueWithGoogle: 'המשך עם חשבון Google',
  connectingGoogle: 'מתחבר לחשבון Google...',
  popupBlockedFallback: 'החלון הקופץ נחסם? התחבר עם Google בחלון מלא',
  orDivider: 'או',
  displayNamePlaceholder: 'שם מלא או כינוי בקהילה',
  displayNameOptionalPlaceholder: 'שם תצוגה בקהילה (אופציונלי)',
  emailPlaceholder: 'כתובת אימייל',
  passwordPlaceholder: 'סיסמה',
  showPassword: 'הצג סיסמה',
  hidePassword: 'הסתר סיסמה',
  ageGroup: 'קבוצת גיל:',
  termsCheckbox: 'אני מאשר/ת שגילי 13 ומעלה ומסכים/ה לתנאי השימוש ומדיניות הפרטיות.',
  signInBtn: 'התחברות',
  signUpBtn: 'צור חשבון חדש',
  forgotPassword: 'שכחת סיסמה?',
  emailOtpBtn: 'קוד חד-פעמי למייל',
  createAccountBtn: 'יצירת חשבון חדש',
  alreadyHaveAccountBtn: 'כבר יש לי חשבון · חזרה להתחברות',
  sendOtpBtn: 'שלח קוד בן 6 ספרות לאימייל',
  sendingOtpBtn: 'שולח קוד...',
  backToSignIn: 'חזרה להתחברות רגילה',
  changeEmail: 'שנה אימייל',
  previewCodeLabel: 'קוד זמני להדגמה:',
  verifyOtpBtn: 'אמת קוד והיכנס',
  resendCode: 'שלח קוד חדש',
  resendCooldownPrefix: 'שלח שוב',
  back: 'חזרה',
  brandSignature: 'קהילת הג׳ונגל הישראלית',
  topSignIn: 'כניסה',
  topSignUp: 'הרשמה',
  errInvalidEmail: 'נא להזין כתובת אימייל תקינה.',
  errShortPassword: 'הסיסמה חייבת להכיל לפחות 6 תווים.',
  errAcceptTerms: 'נא לאשר שגילך 13+ והסכמה לתנאי השימוש ומדיניות הפרטיות.',
  errSignInFailed: 'ההתחברות לא הצליחה. בדקו את הפרטים ונסו שוב.',
  errEnterEmailForReset: 'הזינו קודם כתובת אימייל בשדה למעלה כדי שנשלח קישור לאיפוס סיסמה.',
  errOtpSendFailed: 'לא ניתן לשלוח קוד כרגע.',
  errOtpInvalidCode: 'הקוד שגוי או שפג תוקפו.',
  errOtpEnter6Digits: 'נא להזין קוד בן 6 ספרות.',
  statusVerificationSent: 'שלחנו קישור אימות לאימייל שלך — אשרו אותו והתחברו מיד.',
  statusOtpSent: 'קוד בן 6 ספרות נשלח לאימייל שלך.',
  footerSignUp: 'הרשמה',
  footerSignIn: 'התחברות',
  footerOtp: 'קוד חד-פעמי למייל',
  footerGoogle: 'כניסה עם Google',
  footerTerms: 'תנאי שימוש',
  footerPrivacy: 'מדיניות פרטיות',
  footerHelpDomain: 'עזרה וחיבור דומיין',
  footerCookies: 'עוגיות',
  footerDmca: 'DMCA',
  footerDeleteAccount: 'מחיקת פרופיל',
  closeLabel: 'סגור',
  gotItBtn: 'הבנתי',
  legalTermsTitle: 'תנאי שימוש — chatfxp.com',
  legalTermsBody:
    'ההצטרפות לפורטל chatfxp.com מיועדת לגילאי 13 ומעלה, והשימוש במתחמי ההיכרויות מותר לגילאי 18 ומעלה בלבד. חברי הקהילה אחראים לתוכן ולמודעות שהם מפרסמים ומתחייבים לשיח מכבד, שמירה על פרטיות, הימנעות מספאם וכיבוד זכויות יוצרים. האתר הוא קהילה עצמאית ואינו קשור לאתר FXP.',
  legalAiDisclaimer:
    'הבהרה חשובה: תכני הורוסקופ, רוחניות וכלים קהילתיים באתר מוצגים להשראה, לימוד ומידע כללי בלבד ואינם מהווים פסק הלכה, ייעוץ רפואי, משפטי או פיננסי מחייב.',
  legalPrivacyTitle: 'מדיניות פרטיות ותיקון 13 לחוק הגנת הפרטיות — chatfxp.com',
  legalPrivacyBody:
    'בהתאם לתיקון 13 לחוק הגנת הפרטיות הישראלי ול-GDPR, אנו אוספים מינימום נתונים הנדרש לתפעול הפרופיל, ההודעות והעדפותיך. פרופילי היכרויות מוגנים וחסומים ממנועי חיפוש, ודיוור שיווקי נשלח אך ורק בהסכמה מפורשת מראש (סעיף 30א לחוק התקשורת). באפשרותך לעיין בנתונים, לייצא אותם או למחוק את החשבון בכל עת.',
  legalHelpTitle: 'עזרה, תמיכה וחיבור דומיין',
  legalHelpBody:
    'נתקלתם בבעיית התחברות עם Google על הדומיין chatfxp.com? ודאו ש-chatfxp.com ו-www.chatfxp.com מאושרים תחת Authorized Domains ב-Firebase Authentication, או התחברו מיד באמצעות קוד חד-פעמי למייל (OTP) או QR.',
  legalCookiesTitle: 'הודעת עוגיות (Cookies) ואחסון מקומי',
  legalCookiesBody:
    'האתר משתמש בעוגיות חיוניות וב-localStorage לשמירת מצב ההתחברות, בחירת השפה, הגדרות נגישות והעדפות תצוגה. איננו מוכרים נתוני גלישה לצדדים שלישיים.',
  legalDmcaTitle: 'זכויות יוצרים ודיווח DMCA',
  legalDmcaBody:
    'chatfxp.com מכבד קניין רוחני. להסרת תוכן מפר לפי DMCA או חוק זכות יוצרים הישראלי, שלחו קישור מדויק ופרטי בעלות אל dmca@chatfxp.com ונטפל בפנייה במהירות.',
  legalDeleteTitle: 'בקשת מחיקת פרופיל והסרת נתונים',
  legalDeleteBody:
    'ניתן למחוק את הפרופיל שלך מיידית מתוך הגדרות הפרטיות לאחר התחברות, או להגיש כאן בקשת מחיקה לפי כתובת האימייל המשויכת לחשבון.',
  legalDeleteEmailPlaceholder: 'כתובת האימייל של החשבון למחיקה',
  legalDeleteSubmit: 'שלח בקשת מחיקה',
  legalDeleteSubmitted: 'בקשת מחיקת החשבון נקלטה. אימייל אישור סופי יישלח לכתובת שהזנת.',
};

const EN_DICT: AuthTranslationDict = {
  membersOnly: 'Private community · Members login',
  loggedInOnPhone: 'Already logged in on your phone?',
  qrGenerating: 'Generating secure QR...',
  qrApproved: 'Approved! Signing in...',
  qrScannedBanner: 'Phone scanned! Tap "Approve desktop login" on your phone.',
  qrCancelled: 'Cancelled on phone. Generating a fresh code...',
  qrReload: 'Reload QR code',
  qrInstructions: 'Scan the QR code with your phone camera or copy the pairing code to sign in immediately.',
  qrCopyCode: 'Copy code',
  qrCopiedCode: 'Code copied!',
  qrCopyLink: 'Copy link',
  qrCopiedLink: 'Link copied!',
  qrRegenerate: 'New code',
  qrExpiresIn: 'Expires in:',
  qrPollingStatus: 'Waiting for phone approval...',
  valueLine: 'Forums · Live Chat · Stage · Dating · Nightlife · Travel',
  signInTitle: 'Log in to chatfxp',
  signUpTitle: 'Create your chatfxp account',
  otpTitle: 'Sign in with a 6-digit email code',
  continueWithGoogle: 'Continue with Google',
  connectingGoogle: 'Connecting to Google...',
  popupBlockedFallback: 'Popup blocked? Continue with Google redirect',
  orDivider: 'or',
  displayNamePlaceholder: 'Full name or community handle',
  displayNameOptionalPlaceholder: 'Display name (optional)',
  emailPlaceholder: 'Email address',
  passwordPlaceholder: 'Password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  ageGroup: 'Age group:',
  termsCheckbox: 'I confirm I am 13+ and agree to the Terms of Service and Privacy Policy.',
  signInBtn: 'Log in',
  signUpBtn: 'Create account',
  forgotPassword: 'Forgotten password?',
  emailOtpBtn: 'One-time email code',
  createAccountBtn: 'Create new account',
  alreadyHaveAccountBtn: 'Already have an account? Log in',
  sendOtpBtn: 'Send 6-digit email code',
  sendingOtpBtn: 'Sending code...',
  backToSignIn: 'Back to standard login',
  changeEmail: 'Change email',
  previewCodeLabel: 'Preview demo code:',
  verifyOtpBtn: 'Verify & log in',
  resendCode: 'Resend code',
  resendCooldownPrefix: 'Resend',
  back: 'Back',
  brandSignature: 'Green Jungle Community',
  topSignIn: 'Log in',
  topSignUp: 'Sign up',
  errInvalidEmail: 'Please enter a valid email address.',
  errShortPassword: 'Password must be at least 6 characters.',
  errAcceptTerms: 'Please confirm you are 13+ and agree to the Terms & Privacy Policy.',
  errSignInFailed: 'Sign in failed. Check your credentials and try again.',
  errEnterEmailForReset: 'Enter your email address above first so we can send a password reset link.',
  errOtpSendFailed: 'Unable to send code right now.',
  errOtpInvalidCode: 'Invalid or expired code.',
  errOtpEnter6Digits: 'Please enter the 6-digit code.',
  statusVerificationSent: 'Verification link sent to your email — confirm it and sign in.',
  statusOtpSent: 'A 6-digit login code has been sent to your email.',
  footerSignUp: 'Sign up',
  footerSignIn: 'Log in',
  footerOtp: 'Email OTP',
  footerGoogle: 'Google Login',
  footerTerms: 'Terms of Service',
  footerPrivacy: 'Privacy Policy',
  footerHelpDomain: 'Help & Domain Setup',
  footerCookies: 'Cookies',
  footerDmca: 'DMCA',
  footerDeleteAccount: 'Delete Profile',
  closeLabel: 'Close',
  gotItBtn: 'Got it',
  legalTermsTitle: 'Terms of Service — chatfxp.com',
  legalTermsBody:
    'chatfxp.com is open to members aged 13 and older. Members agree to respectful conduct, privacy protection, and copyright compliance across all hubs.',
  legalAiDisclaimer:
    'Disclaimer: Horoscope, spiritual guidance, AI Rabbi, and automated summaries are for general inspiration and informational use only and do not constitute binding religious, medical, legal, or financial advice.',
  legalPrivacyTitle: 'Privacy Policy & GDPR — chatfxp.com',
  legalPrivacyBody:
    'We collect only the minimum data required to run your profile, messages, and preferences. Under GDPR and privacy laws, you can export or permanently delete your account at any time.',
  legalHelpTitle: 'Help & Domain Connection',
  legalHelpBody:
    'Having trouble with Google Sign-In on chatfxp.com? Ensure chatfxp.com and www.chatfxp.com are allowlisted under Authorized Domains in Firebase Authentication, or sign in instantly with Email OTP or QR pairing.',
  legalCookiesTitle: 'Cookies & Local Storage Notice',
  legalCookiesBody:
    'We use essential cookies and browser localStorage to remember your session, selected language, accessibility settings, and view preferences. We never sell browsing data.',
  legalDmcaTitle: 'DMCA & Copyright Policy',
  legalDmcaBody:
    'chatfxp.com respects intellectual property. To submit a DMCA takedown request, email dmca@chatfxp.com with the exact URL and proof of ownership.',
  legalDeleteTitle: 'Profile & Data Deletion Request',
  legalDeleteBody:
    'You can delete your profile directly from Account Privacy Settings once signed in, or submit an account deletion request below using your registered email.',
  legalDeleteEmailPlaceholder: 'Registered email address to delete',
  legalDeleteSubmit: 'Submit deletion request',
  legalDeleteSubmitted: 'Your profile deletion request has been logged. A final confirmation email will be sent.',
};

const AR_DICT: AuthTranslationDict = {
  ...EN_DICT,
  membersOnly: 'مجتمع خاص · تسجيل دخول الأعضاء',
  loggedInOnPhone: 'مسجل الدخول على هاتفك؟',
  qrGenerating: 'جارٍ إنشاء رمز QR آمن...',
  qrApproved: 'تمت الموافقة! جارٍ الدخول...',
  qrInstructions: 'امسح رمز QR بكاميرا الهاتف أو انسخ رمز الربط لتسجيل الدخول فورًا.',
  qrCopyCode: 'نسخ الرمز',
  qrCopiedCode: 'تم النسخ!',
  qrCopyLink: 'نسخ الرابط',
  qrCopiedLink: 'تم نسخ الرابط!',
  qrRegenerate: 'رمز جديد',
  qrExpiresIn: 'ينتهي خلال:',
  qrPollingStatus: 'بانتظار موافقة الهاتف...',
  valueLine: 'منتديات · دردشة مباشرة · إبداع · تعارف · ترفيه · سفر',
  signInTitle: 'تسجيل الدخول إلى chatfxp',
  signUpTitle: 'إنشاء حساب جديد في chatfxp',
  otpTitle: 'الدخول برمز لمرة واحدة عبر البريد',
  continueWithGoogle: 'المتابعة باستخدام Google',
  connectingGoogle: 'جارٍ الاتصال بـ Google...',
  orDivider: 'أو',
  displayNamePlaceholder: 'الاسم الكامل أو اللقب',
  emailPlaceholder: 'البريد الإلكتروني',
  passwordPlaceholder: 'كلمة المرور',
  signInBtn: 'تسجيل الدخول',
  signUpBtn: 'إنشاء حساب',
  forgotPassword: 'نسيت كلمة المرور؟',
  emailOtpBtn: 'رمز لمرة واحدة للبريد',
  createAccountBtn: 'إنشاء حساب جديد',
  alreadyHaveAccountBtn: 'لديك حساب بالفعل؟ تسجيل الدخول',
  sendOtpBtn: 'إرسال رمز من 6 أرقام',
  verifyOtpBtn: 'تحقق وسجّل الدخول',
  topSignIn: 'دخول',
  topSignUp: 'تسجيل',
  footerSignUp: 'تسجيل',
  footerSignIn: 'دخول',
  footerOtp: 'رمز للبريد',
  footerGoogle: 'دخول Google',
  footerTerms: 'شروط الاستخدام',
  footerPrivacy: 'سياسة الخصوصية',
  footerHelpDomain: 'المساعدة وربط النطاق',
  footerCookies: 'ملفات الارتباط',
  footerDeleteAccount: 'حذف الحساب',
  gotItBtn: 'حسنًا',
  closeLabel: 'إغلاق',
  legalTermsTitle: 'شروط الاستخدام — chatfxp.com',
  legalPrivacyTitle: 'سياسة الخصوصية و GDPR — chatfxp.com',
  legalHelpTitle: 'المساعدة وإعداد النطاق',
  legalAiDisclaimer:
    'تنويه: محتوى الأبراج والإرشاد الروحي والذكاء الاصطناعي للتثقيف والإلهام العام فقط ولا يُعد فتوى أو استشارة طبية أو قانونية ملزمة.',
};

const RU_DICT: AuthTranslationDict = {
  ...EN_DICT,
  membersOnly: 'Закрытое сообщество · Вход для участников',
  loggedInOnPhone: 'Уже вошли на телефоне?',
  qrGenerating: 'Создание безопасного QR...',
  qrApproved: 'Подтверждено! Входим...',
  qrInstructions: 'Отсканируйте QR-код камерой телефона или скопируйте код сопряжения для мгновенного входа.',
  qrCopyCode: 'Копировать код',
  qrCopiedCode: 'Код скопирован!',
  qrCopyLink: 'Копировать ссылку',
  qrCopiedLink: 'Ссылка скопирована!',
  qrRegenerate: 'Новый код',
  qrExpiresIn: 'Истекает через:',
  qrPollingStatus: 'Ожидание подтверждения с телефона...',
  valueLine: 'Форумы · Чат · Творчество · Знакомства · Ночная жизнь · Путешествия',
  signInTitle: 'Вход в chatfxp',
  signUpTitle: 'Создать аккаунт chatfxp',
  otpTitle: 'Вход по одноразовому коду на email',
  continueWithGoogle: 'Продолжить с Google',
  connectingGoogle: 'Подключение к Google...',
  orDivider: 'или',
  displayNamePlaceholder: 'Имя или никнейм',
  emailPlaceholder: 'Электронная почта',
  passwordPlaceholder: 'Пароль',
  signInBtn: 'Войти',
  signUpBtn: 'Создать аккаунт',
  forgotPassword: 'Забыли пароль?',
  emailOtpBtn: 'Одноразовый код на email',
  createAccountBtn: 'Создать новый аккаунт',
  alreadyHaveAccountBtn: 'Уже есть аккаунт? Войти',
  sendOtpBtn: 'Отправить 6-значный код',
  verifyOtpBtn: 'Подтвердить и войти',
  topSignIn: 'Войти',
  topSignUp: 'Регистрация',
  footerSignUp: 'Регистрация',
  footerSignIn: 'Вход',
  footerOtp: 'Код на email',
  footerGoogle: 'Вход Google',
  footerTerms: 'Условия использования',
  footerPrivacy: 'Конфиденциальность',
  footerHelpDomain: 'Помощь и домен',
  footerCookies: 'Cookies',
  footerDeleteAccount: 'Удалить профиль',
  gotItBtn: 'Понятно',
  closeLabel: 'Закрыть',
};

const TH_DICT: AuthTranslationDict = {
  ...EN_DICT,
  membersOnly: 'ชุมชนสมาชิก · เข้าสู่ระบบ',
  loggedInOnPhone: 'เข้าสู่ระบบบนมือถืออยู่แล้ว?',
  qrGenerating: 'กำลังสร้างรหัส QR ที่ปลอดภัย...',
  qrApproved: 'อนุมัติแล้ว! กำลังเข้าสู่ระบบ...',
  qrInstructions: 'สแกน QR ด้วยกล้องมือถือ หรือคัดลอกรหัสจับคู่เพื่อเข้าสู่ระบบทันที',
  qrCopyCode: 'คัดลอกรหัส',
  qrCopiedCode: 'คัดลอกแล้ว!',
  qrCopyLink: 'คัดลอกลิงก์',
  qrCopiedLink: 'คัดลอกลิงก์แล้ว!',
  qrRegenerate: 'สร้างรหัสใหม่',
  qrExpiresIn: 'หมดอายุใน:',
  qrPollingStatus: 'รอการยืนยันจากมือถือ...',
  valueLine: 'ฟอรั่ม · แชทสด · งานเขียน · หาเพื่อน · เที่ยวกลางคืน · ท่องเที่ยว',
  signInTitle: 'เข้าสู่ระบบ chatfxp',
  signUpTitle: 'สร้างบัญชีใหม่ chatfxp',
  otpTitle: 'เข้าสู่ระบบด้วยรหัส OTP ทางอีเมล',
  continueWithGoogle: 'ดำเนินการต่อด้วย Google',
  connectingGoogle: 'กำลังเชื่อมต่อ Google...',
  orDivider: 'หรือ',
  displayNamePlaceholder: 'ชื่อหรือชื่อผู้ใช้',
  emailPlaceholder: 'อีเมล',
  passwordPlaceholder: 'รหัสผ่าน',
  signInBtn: 'เข้าสู่ระบบ',
  signUpBtn: 'สมัครสมาชิก',
  forgotPassword: 'ลืมรหัสผ่าน?',
  emailOtpBtn: 'รหัส OTP ทางอีเมล',
  createAccountBtn: 'สร้างบัญชีใหม่',
  alreadyHaveAccountBtn: 'มีบัญชีแล้ว? เข้าสู่ระบบ',
  sendOtpBtn: 'ส่งรหัส 6 หลัก',
  verifyOtpBtn: 'ยืนยันและเข้าสู่ระบบ',
  topSignIn: 'เข้าสู่ระบบ',
  topSignUp: 'สมัครสมาชิก',
  footerSignUp: 'สมัครสมาชิก',
  footerSignIn: 'เข้าสู่ระบบ',
  footerOtp: 'รหัส OTP อีเมล',
  footerGoogle: 'เข้าสู่ระบบ Google',
  footerTerms: 'ข้อกำหนดการใช้งาน',
  footerPrivacy: 'นโยบายความเป็นส่วนตัว',
  footerHelpDomain: 'ช่วยเหลือและโดเมน',
  footerCookies: 'คุกกี้',
  footerDeleteAccount: 'ลบบัญชี',
  gotItBtn: 'รับทราบ',
  closeLabel: 'ปิด',
};

const ES_DICT: AuthTranslationDict = {
  ...EN_DICT,
  membersOnly: 'Comunidad privada · Acceso de miembros',
  loggedInOnPhone: '¿Ya iniciaste sesión en tu teléfono?',
  qrGenerating: 'Generando código QR seguro...',
  qrApproved: '¡Aprobado! Iniciando sesión...',
  qrInstructions: 'Escanea el código QR con tu teléfono o copia el código de vinculación para entrar al instante.',
  qrCopyCode: 'Copiar código',
  qrCopiedCode: '¡Código copiado!',
  qrCopyLink: 'Copiar enlace',
  qrCopiedLink: '¡Enlace copiado!',
  qrRegenerate: 'Nuevo código',
  qrExpiresIn: 'Expira en:',
  qrPollingStatus: 'Esperando aprobación en el teléfono...',
  valueLine: 'Foros · Chat en vivo · Creación · Citas · Vida nocturna · Viajes',
  signInTitle: 'Iniciar sesión en chatfxp',
  signUpTitle: 'Crea tu cuenta en chatfxp',
  otpTitle: 'Entrar con código de un solo uso',
  continueWithGoogle: 'Continuar con Google',
  connectingGoogle: 'Conectando con Google...',
  orDivider: 'o',
  displayNamePlaceholder: 'Nombre o apodo',
  emailPlaceholder: 'Correo electrónico',
  passwordPlaceholder: 'Contraseña',
  signInBtn: 'Iniciar sesión',
  signUpBtn: 'Crear cuenta',
  forgotPassword: '¿Olvidaste tu contraseña?',
  emailOtpBtn: 'Código por correo (OTP)',
  createAccountBtn: 'Crear cuenta nueva',
  alreadyHaveAccountBtn: '¿Ya tienes cuenta? Iniciar sesión',
  sendOtpBtn: 'Enviar código de 6 dígitos',
  verifyOtpBtn: 'Verificar y entrar',
  topSignIn: 'Entrar',
  topSignUp: 'Registrarse',
  footerSignUp: 'Registrarse',
  footerSignIn: 'Entrar',
  footerOtp: 'Código OTP',
  footerGoogle: 'Google Login',
  footerTerms: 'Términos de uso',
  footerPrivacy: 'Privacidad',
  footerHelpDomain: 'Ayuda y dominio',
  footerCookies: 'Cookies',
  footerDeleteAccount: 'Eliminar perfil',
  gotItBtn: 'Entendido',
  closeLabel: 'Cerrar',
};

export const AUTH_DICTIONARIES: Record<PortalLanguageId, AuthTranslationDict> = {
  he: HE_DICT,
  en: EN_DICT,
  ar: AR_DICT,
  ru: RU_DICT,
  th: TH_DICT,
  es: ES_DICT,
};

const LANG_STORAGE_KEY = 'chatfxp-portal-lang-v1';
const LANG_CHANGE_EVENT = 'chatfxp:lang-change';

export function getLanguageMeta(lang: PortalLanguageId): PortalLanguageMeta {
  return PORTAL_LANGUAGES.find((l) => l.id === lang) || PORTAL_LANGUAGES[0];
}

export function loadPortalLanguage(): PortalLanguageId {
  if (typeof window === 'undefined') return 'he';
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw && raw in AUTH_DICTIONARIES) {
      return raw as PortalLanguageId;
    }
  } catch {
    // Ignore storage error
  }
  return 'he';
}

export function applyDocumentLanguage(lang: PortalLanguageId): void {
  if (typeof document === 'undefined') return;
  const meta = getLanguageMeta(lang);
  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dir = meta.dir;
}

export function savePortalLanguage(lang: PortalLanguageId): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage error
    }
    applyDocumentLanguage(lang);
    window.dispatchEvent(new CustomEvent<PortalLanguageId>(LANG_CHANGE_EVENT, { detail: lang }));
  }
}

export function usePortalI18n() {
  const [lang, setLangState] = useState<PortalLanguageId>(loadPortalLanguage);

  useEffect(() => {
    applyDocumentLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const onChange = (ev: Event) => {
      const next = (ev as CustomEvent<PortalLanguageId>).detail;
      if (next && next in AUTH_DICTIONARIES) {
        setLangState(next);
      }
    };
    window.addEventListener(LANG_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(LANG_CHANGE_EVENT, onChange);
  }, []);

  const setLang = useCallback((next: PortalLanguageId) => {
    setLangState(next);
    savePortalLanguage(next);
  }, []);

  const meta = getLanguageMeta(lang);
  const t = AUTH_DICTIONARIES[lang];

  return {
    lang,
    setLang,
    dir: meta.dir,
    htmlLang: meta.htmlLang,
    isRtl: meta.dir === 'rtl',
    t,
  };
}
