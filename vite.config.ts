import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

import { cloudflare } from "@cloudflare/vite-plugin";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['favicon.svg'],
    manifest: {
      name: 'Mathe-Trainer · Brückenkurs',
      short_name: 'Mathe-Trainer',
      description: 'Spaced-Repetition-Mathetraining für den Brückenkurs',
      theme_color: '#4338ca',
      background_color: '#f6f3ec',
      display: 'standalone',
      start_url: '/',
      icons: [
        { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,woff2}'],
      // SPA-Fallback: alle Navigations-Requests (z.B. /stats, /settings)
      // auf index.html mappen, damit clientseitiges Routing offline läuft.
      navigateFallback: 'index.html',
    },
  }), cloudflare()],
})