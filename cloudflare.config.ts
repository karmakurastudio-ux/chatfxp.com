/**
 * Cloudflare Vite Plugin v2 configuration for chatfxp.com.
 *
 * Maps the apex domain, www, and all 19 portal subsites to this single
 * Cloudflare Edge Router Worker with Service Bindings to chatfxp-api,
 * chatfxp-seo, chatfxp-ingest, and chatfxp-content.
 */
export default {
  worker: {
    name: 'chatfxp-portal',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-24',
    workersDev: true,
    domains: [
      'chatfxp.com',
      'www.chatfxp.com',
    ],
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: [
        '/api/*',
        '/go/*',
        '/sitemap.xml',
        '/sitemap-forums.xml',
        '/sitemap-articles.xml',
        '/sitemap-media.xml',
        '/robots.txt',
        '/llms.txt',
        '/.well-known/llms.txt',
        '/.well-known/security.txt',
        '/llms-full.txt',
        '/ai.txt',
        '/rss.xml',
        '/topics',
        '/topic/*',
        '/category/*',
        '/_portal-archive-index',
        '/internal-crawler-trap',
        '/',
        '/explore',
        '/explore/*',
      ],
    },
    env: {
      ASSETS: { type: 'assets' },
      AI: { type: 'ai' },
      API_SERVICE: { type: 'worker', worker: 'chatfxp-api' },
      SEO_SERVICE: { type: 'worker', worker: 'chatfxp-seo' },
      INGEST_SERVICE: { type: 'worker', worker: 'chatfxp-ingest' },
      CONTENT_SERVICE: { type: 'worker', worker: 'chatfxp-content' },
      CORE_OS_SERVICE: { type: 'worker', worker: 'chatfxp-core-os' },
      AI_MODEL: { type: 'text', value: '@cf/meta/llama-3.1-8b-instruct-fp8-fast' },
      ROOT_DOMAIN: { type: 'text', value: 'chatfxp.com' },
    },
  },
};
