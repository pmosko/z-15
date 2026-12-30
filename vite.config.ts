import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  plugins: [VitePWA({
    registerType: 'prompt', injectRegister: false,
    workbox: { globPatterns: ['**/*.{html,js,css,svg,json,pdf,ttf}'], maximumFileSizeToCacheInBytes: 4_000_000 },
    manifest: { name: 'Z-15 w minutę', short_name: 'Z-15', description: 'Wniosek o zasiłek opiekuńczy na dziecko', lang: 'pl', start_url: './', scope: './', display: 'standalone', background_color: '#f3f6f7', theme_color: '#0b5d66', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
  })],
});
