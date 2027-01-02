import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Petrol Ofisi Tycoon',
        short_name: 'Petrol Tycoon',
        description: 'Sıfırdan akaryakıt imparatorluğunu kur! Tablet ve mobil için modern petrol istasyonu yönetim oyunu.',
        lang: 'tr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f8fafc',
        theme_color: '#ffffff',
        categories: ['games', 'simulation'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-three',
              test: /node_modules[\\/]three[\\/]/,
              priority: 40,
            },
            {
              name: 'station-models',
              test: /src[\\/]game[\\/]three[\\/]models[\\/]/,
              priority: 30,
            },
            {
              name: 'game-core',
              test: /[\\/]src[\\/]core[\\/]/,
              priority: 25,
            },
            {
              name: 'station-engine',
              test: /[\\/]src[\\/]game[\\/]three[\\/]/,
              priority: 20,
            },
            {
              name: 'game-ui',
              test: /[\\/]src[\\/]ui[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
