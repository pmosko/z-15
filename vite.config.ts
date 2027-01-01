import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
// Data commitu, nie chwila budowania: ten sam kod daje ten sam wynik.
const date = (() => { try { return execFileSync('git', ['log', '-1', '--format=%cs'], { encoding: 'utf8' }).trim(); } catch { return '1970-01-01'; } })();
const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
export default defineConfig({
  define: { __BUILD__: JSON.stringify({ version, date, repo: process.env.GITHUB_REPOSITORY ?? 'pmosko/z-15' }) },
  base: './',
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'poradnik/index.html', 'en/index.html', 'uk/index.html'] }, assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  plugins: [VitePWA({
    registerType: 'prompt', injectRegister: false,
    workbox: { globPatterns: ['**/*.{html,js,css,svg,json,pdf,ttf,woff2}'], navigateFallbackDenylist: [/\/(poradnik|en|uk)(\/|$)/], globIgnores: ['**/[6-9]-*.svg'], maximumFileSizeToCacheInBytes: 4_000_000 },
    manifest: { name: 'Z-15 w minutę', short_name: 'Z-15', description: 'Wniosek o zasiłek opiekuńczy na dziecko albo inną chorą osobę z rodziny', lang: 'pl', start_url: './', scope: './', display: 'standalone', background_color: '#eceff4', theme_color: '#1d3fae', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
  }), {
    // Poradnik to zwykłe strony, a manifest aplikacji leży piętro wyżej.
    name: 'poradnik-bez-manifestu', enforce: 'post',
    transformIndexHtml: { order: 'post', handler: (html, { path }) => (path === '/index.html' ? html : html.replace(/<link rel="manifest"[^>]*>/, '')) },
  }],
});
