import {cloudflare} from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  // Automatically activates @cloudflare/vite-plugin (native env.AI binding, zero API keys)
  // when running via Cloudflare Workers CI/Pages or `CLOUDFLARE_PLUGIN=true`.
  const useCloudflarePlugin =
    process.env.CLOUDFLARE_PLUGIN === 'true' ||
    process.env.WORKERS_CI === '1' ||
    process.env.CF_PAGES === '1';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'push-sw.js'],
        manifest: {
          id: '/',
          name: 'chatfxp.com — פורטל הקהילות הישראלי',
          short_name: 'chatfxp',
          description:
            'פורטל קהילות ישראלי בעברית: פורומים, לוח יד שנייה, היכרויות, חדשות חיות, חיי לילה, מוזיקה וצ׳אט בזמן אמת.',
          lang: 'he',
          dir: 'rtl',
          theme_color: '#0f5e43',
          background_color: '#fbfaf6',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          categories: ['social', 'news', 'entertainment'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          importScripts: ['/push-sw.js'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/images/**'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/(forum|news|nightlife|travel|shabbat|robots\.txt|sitemap|llms|ai\.txt|rss\.xml)/,
            /^\/threads\//,
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 16,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      ...(useCloudflarePlugin ? [cloudflare()] : []),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'motion/react',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('/src/data/portalSeed') ||
              id.includes('/src/data/systemProfiles50') ||
              id.includes('/src/data/prayers') ||
              id.includes('/src/data/hevreMekusharimSectorSeed') ||
              id.includes('/src/data/stageSeed') ||
              id.includes('/src/data/newSubsitesSeed') ||
              id.includes('/src/data/schoolSuxSnapshot') ||
              id.includes('/src/data/lailaCitiesSnapshot') ||
              id.includes('/src/data/discoveryShowcaseSeed') ||
              id.includes('/src/data/subsiteMediaCatalog')
            ) {
              return 'data-seeds';
            }
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('node_modules/three')) {
              return 'vendor-three';
            }
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      allowedHosts: true as const,
      ...(process.env.VITE_CF_API_PROXY
        ? {
            proxy: {
              '/cf-api': {
                target: process.env.VITE_CF_API_PROXY,
                changeOrigin: true,
                rewrite: (p: string) => p.replace(/^\/cf-api/, ''),
              },
            },
          }
        : {}),
    },
  };
});
