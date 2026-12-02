import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  define: { __VERSAO__: JSON.stringify(process.env.npm_package_version ?? '0.1.0') },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg', 'data/*.json'],
      manifest: {
        name: 'Tômpero',
        short_name: 'Tômpero',
        description: 'Seu caderno de receitas, com porções e lista de compras.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#F3EEE2',
        theme_color: '#4F5D27',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,json,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: 'CacheFirst', options: { cacheName: 'fontes', expiration: { maxEntries: 20, maxAgeSeconds: 31536000 } } },
          { urlPattern: /^https:\/\/upload\.wikimedia\.org\//, handler: 'CacheFirst', options: { cacheName: 'fotos-exemplo', expiration: { maxEntries: 300, maxAgeSeconds: 2592000 } } },
          { urlPattern: /^https:\/\/www\.themealdb\.com\/images\//, handler: 'CacheFirst', options: { cacheName: 'fotos-mealdb', expiration: { maxEntries: 300, maxAgeSeconds: 2592000 } } }
        ]
      }
    })
  ],
  test: { environment: 'node' }
} as any);
