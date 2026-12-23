import React, { useCallback, useEffect } from 'react';
import type { ExploreRoutePath } from '../../data/exploreData';
import { ExploreLayout } from './ExploreLayout';
import { ExploreHubPage } from './ExploreHubPage';
import { ExploreFeaturesPage } from './ExploreFeaturesPage';
import { ExploreTechnologyPage } from './ExploreTechnologyPage';

interface ExploreRouterProps {
  pathname: string;
  onNavigateExplore: (path: ExploreRoutePath, hash?: string) => void;
  onOpenLogin: () => void;
}

export function normalizeExplorePath(pathname: string): ExploreRoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/explore';
  if (clean === '/explore/features') return '/explore/features';
  if (clean === '/explore/technology') return '/explore/technology';
  return '/explore';
}

export const ExploreRouter: React.FC<ExploreRouterProps> = ({
  pathname,
  onNavigateExplore,
  onOpenLogin,
}) => {
  const activePath = normalizeExplorePath(pathname);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash.replace(/^#/, '');
    if (hash) {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activePath]);

  const handleNavigate = useCallback(
    (nextPath: ExploreRoutePath, hash?: string) => {
      onNavigateExplore(nextPath, hash);
      if (hash && typeof document !== 'undefined') {
        window.setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    },
    [onNavigateExplore],
  );

  const metaByRoute: Record<
    ExploreRoutePath,
    {
      title: string;
      description: string;
      canonical: string;
      breadcrumbHe: string;
    }
  > = {
    '/explore': {
      title: 'מדריך הפורטל הציבורי — chatfxp.com | Israeli Community Portal Showcase',
      description:
        'גלו את כל מתחמי chatfxp.com ללא התחברות: פורומים ישראליים, חדשות RSS ושווקים, הורוסקופ 12 מזלות, סידור ותהילים בקריינות מונחית, חברותא, שידוכים ו-3 מצבי חוויה.',
      canonical: 'https://chatfxp.com/explore',
      breadcrumbHe: 'סקירת הפורטל',
    },
    '/explore/features': {
      title: 'תצוגות חיות ללא התחברות — chatfxp.com | Interactive Portal Previews',
      description:
        'התנסו במודולים של chatfxp.com ללא הרשמה: חדשות RSS ושווקים, בורר הורוסקופ 12 מזלות, קורא סידור מונחה ב-Frank Ruhl Libre, חברותא ושידוכים, ו-3 מצבי חוויה.',
      canonical: 'https://chatfxp.com/explore/features',
      breadcrumbHe: 'תצוגות חיות',
    },
    '/explore/technology': {
      title: 'ארכיטקטורה וטכנולוגיה — chatfxp.com | Technical Stack & Edge Infrastructure',
      description:
        'המחסנית הטכנולוגית של chatfxp.com: React + TypeScript + Tailwind RTL, Cloudflare Edge Workers ו-KV Caching, Open-Meteo, Frankfurter FX, Google News RSS, Whisper Hebrew STT, נגישות ו-GDPR.',
      canonical: 'https://chatfxp.com/explore/technology',
      breadcrumbHe: 'ארכיטקטורה וטכנולוגיה',
    },
  };

  const meta = metaByRoute[activePath];

  return (
    <ExploreLayout
      activePath={activePath}
      pageTitle={meta.title}
      pageDescription={meta.description}
      canonicalUrl={meta.canonical}
      breadcrumbNameHe={meta.breadcrumbHe}
      onNavigate={(p) => handleNavigate(p)}
      onOpenLogin={onOpenLogin}
    >
      {activePath === '/explore/features' ? (
        <ExploreFeaturesPage
          onNavigate={(p) => handleNavigate(p)}
          onOpenLogin={onOpenLogin}
        />
      ) : activePath === '/explore/technology' ? (
        <ExploreTechnologyPage
          onNavigate={(p) => handleNavigate(p)}
          onOpenLogin={onOpenLogin}
        />
      ) : (
        <ExploreHubPage
          onNavigate={handleNavigate}
          onOpenLogin={onOpenLogin}
        />
      )}
    </ExploreLayout>
  );
};
