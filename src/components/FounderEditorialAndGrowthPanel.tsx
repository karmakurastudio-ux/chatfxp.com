import { useState } from 'react';
import {
  Copy,
  FlaskConical,
  Link2,
  Newspaper,
  PauseCircle,
  Pin,
  PlayCircle,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  SUBSITES,
  type AbExperiment,
  type AffiliateLink,
  type EditorialArticle,
  type EditorialStatus,
  type PostSubsiteId,
  type SystemPersona,
} from '../types/portal';

const EDITORIAL_SUBSITES = SUBSITES.filter((s) =>
  ['forum', 'marketplace', 'tips', 'ask', 'meme', 'jobs', 'partners', 'nightlife', 'proud', 'stage', 'schoolsux', 'hevre', 'mekusharim', 'sector51'].includes(s.id),
);

const LOCAL_PARTNER_IMAGES = [
  { label: 'חומרה וטכנולוגיה', url: '/images/portal_hero_tech.jpg' },
  { label: 'טיולים ושותפים', url: '/images/partners_thailand_beach.jpg' },
  { label: 'קהילה ופורומים', url: '/images/meme_cat_coder.jpg' },
  { label: 'חיי לילה ומוזיקה', url: '/images/nightlife_tlv_club.jpg' },
];

const PLACEMENT_SURFACES = [
  { id: 'forum', label: 'פיד פורומים' },
  { id: 'chat_lobby', label: 'לובי צ׳אט' },
  { id: 'news', label: 'כתבות וחדשות' },
  { id: 'media', label: 'וידאו ומוזיקה' },
];

interface EditorialAndAffiliatePanelProps {
  currentUid: string;
  isFounder: boolean;
  systemPersonas: SystemPersona[];
  editorialArticles: EditorialArticle[];
  affiliateLinks: AffiliateLink[];
  onWriteAuditLog: (action: string, targetType: string, targetId: string, details: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export function FounderEditorialAndAffiliatePanel({
  currentUid,
  isFounder,
  systemPersonas,
  editorialArticles,
  affiliateLinks,
  onWriteAuditLog,
  onToast,
}: EditorialAndAffiliatePanelProps) {
  const activePersonas = systemPersonas.filter((p) => p.isActive);
  const [selectedPersonaId, setSelectedPersonaId] = useState(activePersonas[0]?.id || '');
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [subsite, setSubsite] = useState<PostSubsiteId>('forum');
  const [category, setCategory] = useState('סקופים וחדשות');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState(LOCAL_PARTNER_IMAGES[0].url);
  const [status, setStatus] = useState<EditorialStatus>('published');
  const [scheduledForIso, setScheduledForIso] = useState('');
  const [isPinned, setIsPinned] = useState(true);
  const [linkedAffiliateSlug, setLinkedAffiliateSlug] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Partner /go/:slug manager state
  const [slug, setSlug] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState('https://chatfxp.com/');
  const [headlineHe, setHeadlineHe] = useState('');
  const [summaryHe, setSummaryHe] = useState('');
  const [ctaHe, setCtaHe] = useState('לפרטים נוספים');
  const [tagLabelHe, setTagLabelHe] = useState<'תוכן מקודם' | 'שותף'>('שותף');
  const [partnerImageUrl, setPartnerImageUrl] = useState(LOCAL_PARTNER_IMAGES[0].url);
  const [placementSurfaces, setPlacementSurfaces] = useState<string[]>(['forum', 'news']);

  const toggleSurface = (surfaceId: string) => {
    setPlacementSurfaces((prev) =>
      prev.includes(surfaceId) ? prev.filter((s) => s !== surfaceId) : [...prev, surfaceId],
    );
  };

  const syncPartnerToServer = async (payload: {
    slug: string;
    partnerName: string;
    destinationUrl: string;
    trackingId: string;
    fallbackUrl: string;
    isPaused: boolean;
  }) => {
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) return;
      await fetch('/api/admin/partners/sync', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking sync
    }
  };

  const handleSaveAffiliateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (cleanSlug.length < 2 || !destinationUrl.trim().startsWith('http')) {
      onToast('יש להזין מזהה קישור תקין באנגלית וכתובת יעד HTTPS.');
      return;
    }
    setBusyId('save-affiliate');
    try {
      const cleanPartner = partnerName.trim().slice(0, 80) || cleanSlug;
      const cleanFallback = fallbackUrl.trim().startsWith('http')
        ? fallbackUrl.trim().slice(0, 500)
        : 'https://chatfxp.com/';
      const cleanHeadline = headlineHe.trim().slice(0, 140) || cleanPartner;
      const cleanSummary = summaryHe.trim().slice(0, 260) || `הטבה והמלצה מאומתת מקהילת chatfxp.com`;
      const cleanCta = ctaHe.trim().slice(0, 48) || 'לפרטים';
      const surfaces = placementSurfaces.length > 0 ? placementSurfaces : ['forum'];

      const affiliateBatch = writeBatch(db);
      affiliateBatch.set(doc(db, 'affiliateLinks', cleanSlug), {
        slug: cleanSlug,
        partnerName: cleanPartner,
        destinationUrl: destinationUrl.trim().slice(0, 500),
        trackingId: trackingId.trim().slice(0, 120),
        fallbackUrl: cleanFallback,
        isPaused: false,
        clicksCount: 0,
        impressionsCount: 0,
        placementSurfaces: surfaces,
        imageUrl: partnerImageUrl.slice(0, 500),
        headlineHe: cleanHeadline,
        summaryHe: cleanSummary,
        ctaHe: cleanCta,
        tagLabelHe,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Mirror safe public display card into nativeSlots in the same atomic batch (zero tracking secrets!)
      affiliateBatch.set(doc(db, 'nativeSlots', cleanSlug), {
        slug: cleanSlug,
        partnerName: cleanPartner,
        internalPath: `/go/${cleanSlug}`,
        imageUrl: partnerImageUrl.slice(0, 500),
        headlineHe: cleanHeadline,
        summaryHe: cleanSummary,
        ctaHe: cleanCta,
        tagLabelHe,
        placementSurfaces: surfaces,
        isActive: true,
        viewsCount: 0,
        clicksCount: 0,
        updatedAt: serverTimestamp(),
      });
      await affiliateBatch.commit();

      await syncPartnerToServer({
        slug: cleanSlug,
        partnerName: cleanPartner,
        destinationUrl: destinationUrl.trim(),
        trackingId: trackingId.trim(),
        fallbackUrl: cleanFallback,
        isPaused: false,
      });

      await onWriteAuditLog(
        'save_affiliate_link',
        'affiliateLink',
        cleanSlug,
        `נשמר קישור שותף /go/${cleanSlug} עבור ${cleanPartner}`,
      );

      setSlug('');
      setPartnerName('');
      setDestinationUrl('');
      setTrackingId('');
      setHeadlineHe('');
      setSummaryHe('');
      onToast(`קישור chatfxp.com/go/${cleanSlug} פעיל ומסונכרן לכרטיסים הטבעיים.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `affiliateLinks/${cleanSlug}`);
      onToast('שגיאה בשמירת קישור השותף.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePauseAffiliate = async (link: AffiliateLink) => {
    setBusyId(`pause-${link.slug}`);
    try {
      const nextPaused = !link.isPaused;
      const pauseBatch = writeBatch(db);
      pauseBatch.update(doc(db, 'affiliateLinks', link.slug), {
        isPaused: nextPaused,
        updatedAt: serverTimestamp(),
      });
      pauseBatch.update(doc(db, 'nativeSlots', link.slug), {
        isActive: !nextPaused,
        updatedAt: serverTimestamp(),
      });
      try {
        await pauseBatch.commit();
      } catch {
        // Fallback if nativeSlots mirror doc was already deleted
        await updateDoc(doc(db, 'affiliateLinks', link.slug), {
          isPaused: nextPaused,
          updatedAt: serverTimestamp(),
        });
      }
      await syncPartnerToServer({
        slug: link.slug,
        partnerName: link.partnerName,
        destinationUrl: link.destinationUrl,
        trackingId: link.trackingId,
        fallbackUrl: link.fallbackUrl,
        isPaused: nextPaused,
      });
      onToast(
        nextPaused
          ? `קמפיין /go/${link.slug} הושהה — גולשים יופנו אוטומטית לכתובת הגיבוי.`
          : `קמפיין /go/${link.slug} הופעל מחדש.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `affiliateLinks/${link.slug}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEditorial = async (e: React.FormEvent) => {
    e.preventDefault();
    const persona = activePersonas.find((p) => p.id === selectedPersonaId) || activePersonas[0];
    if (!persona) {
      onToast('יש ליצור תחילה דמות מערכת פעילה בטאב "דמויות מערכת".');
      return;
    }
    if (title.trim().length < 2) {
      onToast('יש להזין כותרת כתבה (לפחות 2 תווים).');
      return;
    }

    setBusyId('save-editorial');
    try {
      const affiliateLine = linkedAffiliateSlug
        ? `\n\nקישור שותף מאומת: https://chatfxp.com/go/${linkedAffiliateSlug}`
        : '';
      const fullBody = `${body.trim()}${body.includes('/go/') ? '' : affiliateLine}`.slice(0, 2500);

      const editorialBatch = writeBatch(db);
      let publishedPostId: string | undefined;
      if (status === 'published') {
        const postRef = doc(collection(db, 'posts'));
        editorialBatch.set(postRef, {
          subsite,
          category: category.trim().slice(0, 48) || 'סקופים וחדשות',
          title: title.trim().slice(0, 140),
          body: fullBody,
          authorId: `persona_${persona.id}`,
          authorName: persona.displayName.slice(0, 60),
          authorAvatar: persona.avatarUrl.slice(0, 500),
          city: 'מערכת chatfxp',
          price: 0,
          imageUrl: imageUrl.slice(0, 500),
          isAnonymous: false,
          pollOptions: [],
          likesCount: 0,
          commentsCount: 0,
          isPublic: true,
          isPinned,
          isOfficialEditorial: true,
          postedAsPersonaId: persona.id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        publishedPostId = postRef.id;
      }

      const docPayload: Record<string, unknown> = {
        personaId: persona.id,
        personaName: persona.displayName,
        personaAvatar: persona.avatarUrl,
        personaBadge: persona.badgeLabel,
        subsite,
        category: category.trim().slice(0, 48) || 'סקופים וחדשות',
        title: title.trim().slice(0, 140),
        body: fullBody,
        imageUrl: imageUrl.slice(0, 500),
        isPinned,
        status,
        authorUid: currentUid,
        updatedAt: serverTimestamp(),
      };
      if (linkedAffiliateSlug) docPayload.affiliateSlug = linkedAffiliateSlug;
      if (scheduledForIso.trim()) docPayload.scheduledForIso = scheduledForIso.trim().slice(0, 40);
      if (publishedPostId) docPayload.publishedPostId = publishedPostId;

      if (editingArticleId) {
        editorialBatch.update(doc(db, 'editorialArticles', editingArticleId), docPayload);
      } else {
        const articleRef = doc(collection(db, 'editorialArticles'));
        editorialBatch.set(articleRef, {
          ...docPayload,
          createdAt: serverTimestamp(),
        });
      }
      await editorialBatch.commit();

      await onWriteAuditLog(
        status === 'published' ? 'publish_editorial_article' : 'save_editorial_draft',
        'editorialArticle',
        editingArticleId || publishedPostId || 'new',
        `כתבה "${title.trim().slice(0, 60)}" תחת ${persona.displayName} (${status})`,
      );

      setEditingArticleId(null);
      setTitle('');
      setBody('');
      setLinkedAffiliateSlug('');
      setScheduledForIso('');
      onToast(
        status === 'published'
          ? `הכתבה פורסמה ב-${subsite}.chatfxp.com תחת "${persona.displayName}" ללא חשיפת פרופיל המייסד.`
          : 'הכתבה נשמרה בתור העריכה והתזמון.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'editorialArticles');
      onToast('שגיאה בשמירה או פרסום הכתבה.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Editorial & News Publisher under System/Alter-User */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveEditorial}
          className="lg:col-span-7 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Newspaper className="w-4 h-4 text-blue-600" />
              עורך כתבות, חדשות והודעות מערכת (Alter-User)
            </h3>
            {editingArticleId && (
              <button
                type="button"
                onClick={() => {
                  setEditingArticleId(null);
                  setTitle('');
                  setBody('');
                }}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline"
              >
                בטל עריכה
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                דמות מערכת מפרסמת
              </label>
              <select
                value={selectedPersonaId || activePersonas[0]?.id || ''}
                onChange={(e) => setSelectedPersonaId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {activePersonas.length === 0 ? (
                  <option value="">אין דמויות פעילות</option>
                ) : (
                  activePersonas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} (@{p.handle})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                קהילת יעד
              </label>
              <select
                value={subsite}
                onChange={(e) => setSubsite(e.target.value as PostSubsiteId)}
                className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {EDITORIAL_SUBSITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortLabelHe} ({s.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                סטטוס פרסום
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EditorialStatus)}
                className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="published">פרסם מיד</option>
                <option value="scheduled">תזמן למועד</option>
                <option value="draft">שמור כטיוטה</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="כותרת הכתבה או העדכון הרשמי..."
              className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              maxLength={48}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="קטגוריה (למשל: סקופים וחדשות)"
              className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>

          <textarea
            rows={4}
            maxLength={2500}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="תוכן הכתבה, מדריך או עדכון המערכת בעברית..."
            className="w-full p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                שילוב קישור שותף פנימי (/go/)
              </label>
              <select
                value={linkedAffiliateSlug}
                onChange={(e) => setLinkedAffiliateSlug(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="">ללא קישור שותף</option>
                {affiliateLinks.map((l) => (
                  <option key={l.slug} value={l.slug}>
                    /go/{l.slug} · {l.partnerName} {l.isPaused ? '(מושהה)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {status === 'scheduled' ? 'תאריך ושעת תזמון' : 'תמונת נושא מקומית'}
              </label>
              {status === 'scheduled' ? (
                <input
                  type="datetime-local"
                  value={scheduledForIso}
                  onChange={(e) => setScheduledForIso(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              ) : (
                <select
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  {LOCAL_PARTNER_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded text-blue-600"
              />
              <Pin className="w-3.5 h-3.5 text-blue-600" />
              נעץ בראש הקהילה
            </label>
            <button
              type="submit"
              disabled={busyId === 'save-editorial'}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {busyId === 'save-editorial'
                ? 'מעבד...'
                : status === 'published'
                  ? 'פרסם עכשיו'
                  : status === 'scheduled'
                    ? 'שמור בתזמון'
                    : 'שמור טיוטה'}
            </button>
          </div>
        </form>

        {/* Saved / Scheduled / Published Editorial Queue */}
        <div className="lg:col-span-5 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            כתבות מערכת, טיוטות ותזמונים ({editorialArticles.length})
          </h4>
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
            {editorialArticles.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                עדיין אין כתבות מערכת שמורות.
              </div>
            ) : (
              editorialArticles.map((art) => (
                <div key={art.id} className="p-3 bg-white dark:bg-slate-900/50 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {art.personaName} · {art.subsite}
                    </span>
                    <span className="font-mono">{art.status}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                    {art.title}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingArticleId(art.id);
                        setSelectedPersonaId(art.personaId);
                        setSubsite(art.subsite);
                        setCategory(art.category);
                        setTitle(art.title);
                        setBody(art.body);
                        setStatus(art.status);
                        setIsPinned(art.isPinned);
                        setLinkedAffiliateSlug(art.affiliateSlug || '');
                      }}
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      ערוך כתבה
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteDoc(doc(db, 'editorialArticles', art.id))}
                      aria-label="מחק כתבה"
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Affiliate & Partner /go/:slug Link Manager */}
      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveAffiliateLink}
          className="lg:col-span-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3"
        >
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-emerald-600" />
              מנהל קישורי שותפים פנימיים (chatfxp.com/go/partner)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              עמיד בפני חוסמי פרסומות: מארח תמונות מקומיות, מנתב דרך /go/ ושולח אוטומטית לכתובת גיבוי בהשהיה.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              dir="ltr"
              required
              maxLength={64}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ksp-deals (ללא רווחים)"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
            />
            <input
              type="text"
              required
              maxLength={80}
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="שם השותף בעברית"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>

          <input
            type="url"
            dir="ltr"
            required
            value={destinationUrl}
            onChange={(e) => setDestinationUrl(e.target.value)}
            placeholder="https://partner-site.co.il/campaign"
            className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              dir="ltr"
              maxLength={120}
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="Tracking ID (למשל cfxp_01)"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
            />
            <input
              type="url"
              dir="ltr"
              value={fallbackUrl}
              onChange={(e) => setFallbackUrl(e.target.value)}
              placeholder="Fallback URL בסיום קמפיין"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              maxLength={140}
              value={headlineHe}
              onChange={(e) => setHeadlineHe(e.target.value)}
              placeholder="כותרת הכרטיס הטבעי"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <select
              value={tagLabelHe}
              onChange={(e) => setTagLabelHe(e.target.value as 'תוכן מקודם' | 'שותף')}
              className="h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="שותף">תווית עדינה: שותף</option>
              <option value="תוכן מקודם">תווית עדינה: תוכן מקודם</option>
            </select>
          </div>

          <input
            type="text"
            maxLength={260}
            value={summaryHe}
            onChange={(e) => setSummaryHe(e.target.value)}
            placeholder="תקציר קצר בסגנון פוסט קהילתי..."
            className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              maxLength={48}
              value={ctaHe}
              onChange={(e) => setCtaHe(e.target.value)}
              placeholder="טקסט כפתור (לפרטים)"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <select
              value={partnerImageUrl}
              onChange={(e) => setPartnerImageUrl(e.target.value)}
              className="h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              {LOCAL_PARTNER_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>
                  תמונה מקומית: {img.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PLACEMENT_SURFACES.map((surf) => {
              const active = placementSurfaces.includes(surf.id);
              return (
                <button
                  key={surf.id}
                  type="button"
                  onClick={() => toggleSurface(surf.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {surf.label}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={busyId === 'save-affiliate'}
            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            {busyId === 'save-affiliate' ? 'שומר קישור...' : 'שמור קישור /go/ וכרטיס טבעי'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            קישורי שותפים פעילים ({affiliateLinks.length})
          </h4>
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-[400px] overflow-y-auto">
            {affiliateLinks.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                עדיין לא הוגדרו קישורי /go/. צור את הקישור הראשון כדי לנתב שותפים ולמדוד קליקים.
              </div>
            ) : (
              affiliateLinks.map((link) => (
                <div key={link.slug} className="p-3 bg-white dark:bg-slate-900/50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {link.partnerName} · <span className="font-mono text-blue-600">/go/{link.slug}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate" dir="ltr">
                        {link.destinationUrl} {link.trackingId ? `· id=${link.trackingId}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setLinkedAffiliateSlug(link.slug);
                          onToast(`קישור /go/${link.slug} צורף לכתבה.`);
                        }}
                        className="px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[10px] font-semibold"
                      >
                        הוסף לכתבה
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(`https://chatfxp.com/go/${link.slug}`);
                          onToast(`הועתק: https://chatfxp.com/go/${link.slug}`);
                        }}
                        aria-label="העתק קישור"
                        className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `pause-${link.slug}`}
                        onClick={() => void handleTogglePauseAffiliate(link)}
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 ${
                          link.isPaused
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                        }`}
                      >
                        {link.isPaused ? <PlayCircle className="w-3 h-3" /> : <PauseCircle className="w-3 h-3" />}
                        {link.isPaused ? 'מושהה' : 'פעיל'}
                      </button>
                      {isFounder && (
                        <button
                          type="button"
                          onClick={() => {
                            const delBatch = writeBatch(db);
                            delBatch.delete(doc(db, 'affiliateLinks', link.slug));
                            delBatch.delete(doc(db, 'nativeSlots', link.slug));
                            void delBatch.commit().catch(() => {});
                          }}
                          aria-label="מחק קישור"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// First-Party Cookie A/B Variations Manager
// ============================================================================

interface AbExperimentsPanelProps {
  currentUid: string;
  isFounder: boolean;
  experiments: AbExperiment[];
  onToast: (msg: string) => void;
}

export function FounderAbExperimentsPanel({
  currentUid,
  isFounder,
  experiments,
  onToast,
}: AbExperimentsPanelProps) {
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [surface, setSurface] = useState<AbExperiment['surface']>('feed');
  const [variantALabel, setVariantALabel] = useState('פריסה קלאסית (A)');
  const [variantBLabel, setVariantBLabel] = useState('כרטיס מודגש (B)');
  const [busy, setBusy] = useState(false);

  const handleCreateExperiment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFounder) return;
    const cleanKey = key.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (name.trim().length < 2 || cleanKey.length < 2) {
      onToast('יש להזין שם ניסוי ומזהה באנגלית.');
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db, 'abExperiments'), {
        name: name.trim().slice(0, 100),
        key: cleanKey.slice(0, 64),
        surface,
        isActive: true,
        variantALabel: variantALabel.trim().slice(0, 60) || 'וריאציה A',
        variantBLabel: variantBLabel.trim().slice(0, 60) || 'וריאציה B',
        variantAConfig: 'standard',
        variantBConfig: 'enhanced',
        impressionsA: 0,
        clicksA: 0,
        conversionsA: 0,
        impressionsB: 0,
        clicksB: 0,
        conversionsB: 0,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setName('');
      setKey('');
      onToast('ניסוי A/B צד-ראשון נוצר ופועל בכפוף להסכמת העוגיות של כל משתמש.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'abExperiments');
      onToast('שגיאה ביצירת הניסוי.');
    } finally {
      setBusy(false);
    }
  };

  const ctr = (clicks: number, impressions: number) =>
    impressions > 0 ? `${((clicks / impressions) * 100).toFixed(1)}%` : '0.0%';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleCreateExperiment}
          className="lg:col-span-5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3"
        >
          <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FlaskConical className="w-4 h-4 text-violet-600" />
            ניסוי A/B חדש (First-Party Cookie · כיבוד "הנתונים שלי")
          </h4>
          <input
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="שם הניסוי (למשל: מיקום כרטיס שותף בפיד)"
            className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              dir="ltr"
              required
              maxLength={64}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="feed_native_v1"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
            />
            <select
              value={surface}
              onChange={(e) => setSurface(e.target.value as AbExperiment['surface'])}
              className="h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="feed">פיד פורומים</option>
              <option value="chat_lobby">לובי צ׳אט</option>
              <option value="news">חדשות</option>
              <option value="media">וידאו ומוזיקה</option>
              <option value="home">דף הבית</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={variantALabel}
              onChange={(e) => setVariantALabel(e.target.value)}
              placeholder="תווית וריאציה A"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              value={variantBLabel}
              onChange={(e) => setVariantBLabel(e.target.value)}
              placeholder="תווית וריאציה B"
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!isFounder || busy}
            className="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-xs font-semibold"
          >
            {busy ? 'יוצר ניסוי...' : 'צור והפעל ניסוי A/B'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            ניסויים פעילים ומדידות צד-ראשון ({experiments.length})
          </h4>
          {experiments.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
              אין ניסויים פעילים עדיין. המדידות נשמרות ב-Firestore שלנו בלבד ורק למשתמשים שאישרו אנליטיקה ב"הנתונים שלי".
            </div>
          ) : (
            <div className="space-y-2.5">
              {experiments.map((exp) => (
                <div
                  key={exp.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {exp.name} · <span className="font-mono text-violet-600">{exp.key}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">משטח: {exp.surface}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void updateDoc(doc(db, 'abExperiments', exp.id), {
                            isActive: !exp.isActive,
                            updatedAt: serverTimestamp(),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          exp.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {exp.isActive ? 'פעיל' : 'מושהה'}
                      </button>
                      {isFounder && (
                        <button
                          type="button"
                          onClick={() => void deleteDoc(doc(db, 'abExperiments', exp.id))}
                          aria-label="מחק ניסוי"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{exp.variantALabel}</div>
                      <div className="text-slate-500 mt-0.5">
                        חשיפות: {exp.impressionsA} · קליקים: {exp.clicksA} · CTR: {ctr(exp.clicksA, exp.impressionsA)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{exp.variantBLabel}</div>
                      <div className="text-slate-500 mt-0.5">
                        חשיפות: {exp.impressionsB} · קליקים: {exp.clicksB} · CTR: {ctr(exp.clicksB, exp.impressionsB)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
