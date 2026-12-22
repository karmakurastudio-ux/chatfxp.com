/**
 * Cloudflare Vite Plugin v2 configuration for chatfxp.com.
 *
 * Maps the apex domain, www, and all 14 portal subsites to this single
 * Cloudflare Edge Worker with automatic DNS + SSL provisioning, native
 * Workers AI binding (zero API keys), and static SPA assets.
 */
export default {
  worker: {
    name: 'chatfxp-portal',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-03-01',
    workersDev: true,
    domains: [
      'chatfxp.com',
      'www.chatfxp.com',
      'forum.chatfxp.com',
      'jobs.chatfxp.com',
      'partners.chatfxp.com',
      'nightlife.chatfxp.com',
      'proud.chatfxp.com',
      'girls.chatfxp.com',
      'marketplace.chatfxp.com',
      'dating.chatfxp.com',
      'shlish.chatfxp.com',
      'babylee.chatfxp.com',
      'tips.chatfxp.com',
      'ask.chatfxp.com',
      'news.chatfxp.com',
      'meme.chatfxp.com',
      'stage.chatfxp.com',
      'schoolsux.chatfxp.com',
      'hevre.chatfxp.com',
      'mekusharim.chatfxp.com',
      'sector51.chatfxp.com',
    ],
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*', '/sitemap.xml', '/robots.txt', '/rss.xml', '/'],
    },
    env: {
      ASSETS: { type: 'assets' },
      AI: { type: 'ai' },
      AI_MODEL: { type: 'text', value: '@cf/meta/llama-3.1-8b-instruct' },
      ROOT_DOMAIN: { type: 'text', value: 'chatfxp.com' },
    },
  },
};
