import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  optimizeDeps: {
    exclude: ['tesseract.js'],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-icons/*.png'],
      manifest: {
        name: 'JDR Pokémon',
        short_name: 'JDR Pokémon',
        description: 'Pokédex pour jeu de rôle Pokémon',
        theme_color: '#DC0A2D',
        background_color: '#DC0A2D',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'pwa-icons/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-icons/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Les sprites Pokémon (public/pokemon/) et les icônes uploadées (public/website_icons/)
        // peuvent être trop lourds pour le précache → mis en cache à la volée (runtimeCaching ci-dessous)
        globIgnores: ['pokemon/**', 'website_icons/**'],
        // Ajoute la gestion des notifications Web Push au service worker généré,
        // sans migrer vers injectManifest (voir public/push-sw.js).
        importScripts: ['/push-sw.js'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-cache',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 },
            },
          },
          {
            urlPattern: /\/pokemon\/.*\.png$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pokemon-sprites',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Les sprites animés (copie Cloudflare de Pokédice, puis Showdown) : ils ne changent jamais.
            urlPattern: /\/sprites\/gen5(ani)?\/[^/]+\.(gif|png)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'showdown-sprites',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\/website_icons\/.*\.png$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'website-icons',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
})
