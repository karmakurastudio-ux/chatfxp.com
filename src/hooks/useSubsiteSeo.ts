import { useEffect } from 'react';
import { getSeoImagesForSubsite, SEO_SUBSITES } from '../data/seoCatalog';
import type { PortalPost, SubsiteId } from '../types/portal';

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
    const origin = window.location.origin;
    const canonicalUrl =
      activeSubsite === 'forum' ? `${origin}/` : `${origin}/?subsite=${activeSubsite}`;

    const subsitePosts = posts.filter((p) => p.subsite === activeSubsite).slice(0, 20);
    const curatedPhotos = getSeoImagesForSubsite(activeSubsite);

    // Pick best representative image for OpenGraph / Twitter / Google Discover
    const firstPostWithImage = subsitePosts.find(
      (p) => p.imageUrl && resolveAbsoluteImageUrl(p.imageUrl, origin),
    );
    const primaryImageUrl =
      (firstPostWithImage && resolveAbsoluteImageUrl(firstPostWithImage.imageUrl, origin)) ||
      `${origin}${curatedPhotos[0].path}`;
    const primaryImageAlt = firstPostWithImage
      ? `${firstPostWithImage.title} — ${meta.subdomain}`
      : curatedPhotos[0].title;

    // Collect topical keywords from active posts + subsite domain
    const categoryKeywords = Array.from(
      new Set([
        'chatfxp.com',
        meta.subdomain,
        activeSubsite,
        ...subsitePosts.map((p) => p.category).filter(Boolean),
      ]),
    )
      .slice(0, 14)
      .join(', ');

    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';
    document.title = meta.pageTitle;
    upsertMeta('name', 'description', meta.metaDescription);
    upsertMeta('name', 'keywords', categoryKeywords);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'chatfxp.com');
    upsertMeta('property', 'og:locale', 'he_IL');
    upsertMeta('property', 'og:title', meta.pageTitle);
    upsertMeta('property', 'og:description', meta.metaDescription);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', primaryImageUrl);
    upsertMeta('property', 'og:image:alt', primaryImageAlt);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.pageTitle);
    upsertMeta('name', 'twitter:description', meta.metaDescription);
    upsertMeta('name', 'twitter:image', primaryImageUrl);
    upsertMeta('name', 'twitter:image:alt', primaryImageAlt);
    upsertCanonical(canonicalUrl);

    // Keep shareable URL synced without triggering full reload
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.get('subsite') !== activeSubsite) {
      if (activeSubsite === 'forum' && !currentUrl.searchParams.has('article')) {
        currentUrl.searchParams.delete('subsite');
      } else {
        currentUrl.searchParams.set('subsite', activeSubsite);
      }
      window.history.replaceState({}, '', currentUrl.toString());
    }

    // Build complete ImageObject index for every post photo + curated gallery photo
    const indexedImages: Array<Record<string, unknown>> = [];
    const seenImageUrls = new Set<string>();

    for (const post of subsitePosts) {
      const absUrl = resolveAbsoluteImageUrl(post.imageUrl, origin);
      if (absUrl && !seenImageUrls.has(absUrl)) {
        seenImageUrls.add(absUrl);
        indexedImages.push({
          '@type': 'ImageObject',
          url: absUrl,
          contentUrl: absUrl,
          name: post.title,
          caption: `${post.title} · ${post.category} ב-${meta.subdomain}`,
          inLanguage: 'he-IL',
          mainEntityOfPage: `${origin}/?subsite=${post.subsite}&article=${post.id}`,
          author: {
            '@type': 'Person',
            name: post.isAnonymous ? 'חבר קהילה אנונימי' : post.authorName,
          },
        });
      }
    }

    for (const photo of curatedPhotos) {
      const absUrl = `${origin}${photo.path}`;
      if (!seenImageUrls.has(absUrl)) {
        seenImageUrls.add(absUrl);
        indexedImages.push({
          '@type': 'ImageObject',
          url: absUrl,
          contentUrl: absUrl,
          name: photo.title,
          caption: photo.caption,
          inLanguage: 'he-IL',
          mainEntityOfPage: canonicalUrl,
          ...(photo.geoLocation ? { contentLocation: photo.geoLocation } : {}),
        });
      }
    }

    // Rich @graph Schema.org JSON-LD: CollectionPage + ItemList + BreadcrumbList + ImageGallery
    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${canonicalUrl}#webpage`,
          name: meta.pageTitle,
          description: meta.metaDescription,
          url: canonicalUrl,
          inLanguage: 'he-IL',
          keywords: categoryKeywords,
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
            url: origin,
          },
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
                    : post.createdAt && typeof post.createdAt === 'object' && 'toMillis' in post.createdAt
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
                  description: post.body.slice(0, 220),
                  url: postUrl,
                  inLanguage: 'he-IL',
                  articleSection: post.category,
                  keywords: `${post.category}, ${meta.subdomain}, chatfxp.com`,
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
                  ...(postImageUrl
                    ? {
                        image: {
                          '@type': 'ImageObject',
                          url: postImageUrl,
                          contentUrl: postImageUrl,
                          name: post.title,
                          caption: `${post.title} — ${post.category}`,
                        },
                      }
                    : {}),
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
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'chatfxp.com',
              item: `${origin}/`,
            },
            ...(activeSubsite !== 'forum'
              ? [
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: `${activeSubsite} / chatfxp.com`,
                    item: canonicalUrl,
                  },
                ]
              : []),
          ],
        },
        ...(indexedImages.length > 0
          ? [
              {
                '@type': 'ImageGallery',
                name: `גלריית תמונות — ${meta.pageTitle}`,
                url: canonicalUrl,
                inLanguage: 'he-IL',
                associatedMedia: indexedImages,
              },
            ]
          : []),
        ...(activeSubsite === 'meme' || activeSubsite === 'nightlife' || activeSubsite === 'stage'
          ? [
              {
                '@type': 'VideoObject',
                name: `${meta.pageTitle} — וידאו וסטנדאפ`,
                description: meta.metaDescription,
                thumbnailUrl: primaryImageUrl,
                inLanguage: 'he-IL',
                uploadDate: new Date().toISOString().split('T')[0],
              },
              {
                '@type': 'MusicRecording',
                name: `מוזיקה ופלייליסט — ${meta.subdomain}`,
                inLanguage: 'he-IL',
                url: canonicalUrl,
              },
            ]
          : []),
      ],
    };

    const scriptId = 'chatfxp-dynamic-ld';
    let scriptEl = document.getElementById(scriptId);
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.setAttribute('type', 'application/ld+json');
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(structuredData);
  }, [activeSubsite, posts]);
}
