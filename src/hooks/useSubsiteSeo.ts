import { useEffect } from 'react';
import { getSeoImagesForSubsite, SEO_SUBSITES } from '../data/seoCatalog';
import { SUBSITES, type PortalPost, type SubsiteId } from '../types/portal';

const NOINDEX_SUBSITES = new Set<SubsiteId>(['dating', 'shlish', 'babylee', 'girls']);

const HOME_TITLE_HE = 'פורומים וצ׳אט חי בעברית | chatfxp';
const HOME_DESCRIPTION_HE =
  'הצטרפו לשיחות חיות, פורומים פעילים, לוח יד שנייה, טיפים וקהילות מקומיות בעברית — קהילה ישראלית עצמאית בזמן אמת ב-chatfxp.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function resolveAbsoluteImageUrl(rawUrl: string | undefined, origin: string): string | null {
  if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) return null;
  try {
    return new URL(rawUrl, origin).href;
  } catch {
    return null;
  }
}

export function useSubsiteSeo(activeSubsite: SubsiteId, posts: PortalPost[]): void {
  useEffect(() => {
    const meta = SEO_SUBSITES.find((s) => s.id === activeSubsite) || SEO_SUBSITES[0];
    const subsiteInfo = SUBSITES.find((s) => s.id === activeSubsite);
    const origin = window.location.origin;
    const currentUrl = new URL(window.location.href);
    const hasSearchQuery = Boolean(currentUrl.searchParams.get('q')?.trim());
    const pathname = currentUrl.pathname.toLowerCase();
    const isPrivatePath =
      pathname.startsWith('/admin') ||
      pathname.startsWith('/governance') ||
      pathname.startsWith('/my-data') ||
      pathname.startsWith('/settings') ||
      pathname.startsWith('/inbox') ||
      pathname.startsWith('/profile');

    const shouldNoIndex =
      isPrivatePath || hasSearchQuery || NOINDEX_SUBSITES.has(activeSubsite);

    const isHome = activeSubsite === 'forum' && !currentUrl.searchParams.has('article');
    const pageTitle = isHome ? HOME_TITLE_HE : meta.pageTitle;
    const pageDescription = isHome ? HOME_DESCRIPTION_HE : meta.metaDescription;
    const canonicalUrl = isHome ? `${origin}/` : `${origin}/?subsite=${activeSubsite}`;

    const subsitePosts = posts.filter((p) => p.subsite === activeSubsite).slice(0, 20);
    const curatedPhotos = getSeoImagesForSubsite(activeSubsite);

    const firstPostWithImage = subsitePosts.find(
      (p) => p.imageUrl && resolveAbsoluteImageUrl(p.imageUrl, origin),
    );
    const primaryImageUrl =
      (firstPostWithImage && resolveAbsoluteImageUrl(firstPostWithImage.imageUrl, origin)) ||
      `${origin}${curatedPhotos[0].path}`;
    const primaryImageAlt = firstPostWithImage
      ? `${firstPostWithImage.title} — ${meta.subdomain}`
      : curatedPhotos[0].title;

    const robotsDirective = shouldNoIndex
      ? 'noindex, nofollow, noarchive'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';
    document.title = pageTitle;
    upsertMeta('name', 'description', pageDescription);
    upsertMeta('name', 'robots', robotsDirective);
    upsertMeta('name', 'googlebot', robotsDirective);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'chatfxp.com');
    upsertMeta('property', 'og:locale', 'he_IL');
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', pageDescription);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', primaryImageUrl);
    upsertMeta('property', 'og:image:alt', primaryImageAlt);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', pageDescription);
    upsertMeta('name', 'twitter:image', primaryImageUrl);
    upsertMeta('name', 'twitter:image:alt', primaryImageAlt);
    upsertCanonical(canonicalUrl);

    // Keep shareable URL synced without triggering full reload
    if (currentUrl.searchParams.get('subsite') !== activeSubsite) {
      if (activeSubsite === 'forum' && !currentUrl.searchParams.has('article')) {
        currentUrl.searchParams.delete('subsite');
      } else {
        currentUrl.searchParams.set('subsite', activeSubsite);
      }
      window.history.replaceState({}, '', currentUrl.toString());
    }

    const scriptId = 'chatfxp-dynamic-ld';
    // Do not emit structured data for private / noindex / dating pages
    if (shouldNoIndex) {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
      return;
    }

    const breadcrumbLabelHe = subsiteInfo?.shortLabelHe || meta.pageTitle.split('|')[0].trim();

    // Mark up only visible content: CollectionPage + visible DiscussionForumPosting / Product items + BreadcrumbList
    const structuredGraph: Record<string, unknown>[] = [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#webpage`,
        name: pageTitle,
        description: pageDescription,
        url: canonicalUrl,
        inLanguage: 'he-IL',
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: primaryImageUrl,
          contentUrl: primaryImageUrl,
          caption: primaryImageAlt,
        },
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          name: 'chatfxp.com',
          url: `${origin}/`,
        },
        ...(subsitePosts.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: subsitePosts.length,
                itemListElement: subsitePosts.map((post, index) => {
                  const postImageUrl = resolveAbsoluteImageUrl(post.imageUrl, origin);
                  const postUrl = `${origin}/?subsite=${post.subsite}&article=${post.id}`;
                  const itemType = post.isOfficialEditorial
                    ? 'NewsArticle'
                    : post.subsite === 'marketplace'
                      ? 'Product'
                      : post.subsite === 'stage'
                        ? 'CreativeWork'
                        : 'DiscussionForumPosting';

                  const createdMs =
                    typeof post.createdAt === 'number'
                      ? post.createdAt
                      : typeof post.createdAt === 'string'
                        ? Date.parse(post.createdAt) || Date.now()
                        : post.createdAt &&
                            typeof post.createdAt === 'object' &&
                            'toMillis' in post.createdAt
                          ? post.createdAt.toMillis()
                          : Date.now();

                  return {
                    '@type': 'ListItem',
                    position: index + 1,
                    url: postUrl,
                    item: {
                      '@type': itemType,
                      headline: post.title,
                      name: post.title,
                      text: post.body.slice(0, 220),
                      url: postUrl,
                      inLanguage: 'he-IL',
                      datePublished: new Date(createdMs).toISOString(),
                      author: {
                        '@type': 'Person',
                        name: post.isAnonymous ? 'חבר קהילה אנונימי' : post.authorName,
                      },
                      interactionStatistic: [
                        {
                          '@type': 'InteractionCounter',
                          interactionType: 'https://schema.org/LikeAction',
                          userInteractionCount: post.likesCount || 0,
                        },
                        {
                          '@type': 'InteractionCounter',
                          interactionType: 'https://schema.org/CommentAction',
                          userInteractionCount: post.commentsCount || 0,
                        },
                      ],
                      ...(postImageUrl ? { image: postImageUrl } : {}),
                      ...(post.subsite === 'marketplace' && post.price > 0
                        ? {
                            offers: {
                              '@type': 'Offer',
                              price: String(post.price),
                              priceCurrency: 'ILS',
                              availability: 'https://schema.org/InStock',
                            },
                          }
                        : {}),
                    },
                  };
                }),
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'ראשי · chatfxp',
            item: `${origin}/`,
          },
          ...(!isHome
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: breadcrumbLabelHe,
                  item: canonicalUrl,
                },
              ]
            : []),
        ],
      },
    ];

    let scriptEl = document.getElementById(scriptId);
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.setAttribute('type', 'application/ld+json');
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': structuredGraph,
    });
  }, [activeSubsite, posts]);
}
