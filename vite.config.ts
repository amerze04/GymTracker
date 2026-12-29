import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'release-id',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'gym-tracker-build', content: process.env.GITHUB_SHA ?? 'local' }, injectTo: 'head' }],
  }, VitePWA({
    registerType: 'prompt',
    includeManifestIcons: false,
    manifest: {
      id: './',
      name: 'Gym Tracker',
      short_name: 'Gym Tracker',
      description: 'Your private workout notebook.',
      lang: 'en',
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#f3f6f3',
      theme_color: '#146b52',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,svg}'],
      navigateFallback: 'index.html',
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      skipWaiting: false,
    },
    devOptions: { enabled: false },
  })],
  build: {
    target: 'safari16.4',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
  },
});
