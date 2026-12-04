import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function hashString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  );
}

function pwaServiceWorkerPlugin(): Plugin {
  return {
    name: 'utapick-pwa-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const assetSet = new Set<string>([
        './',
        './index.html',
        './manifest.json',
        './icons/icon-192.png',
        './icons/icon-512.png',
        './icons/icon-maskable-512.png',
      ]);

      const fingerprintParts: string[] = [];

      for (const fileName of Object.keys(bundle).sort()) {
        if (fileName === 'sw.js') continue;
        assetSet.add(`./${fileName}`);

        const output = bundle[fileName];
        if (output.type === 'chunk') {
          fingerprintParts.push(`${fileName}:${output.code.length}`);
        } else if (typeof output.source === 'string') {
          fingerprintParts.push(`${fileName}:${hashString(output.source)}`);
        } else {
          fingerprintParts.push(`${fileName}:${output.source.byteLength}`);
        }
      }

      const cacheVersion = hashString(fingerprintParts.join('|')).slice(0, 10);
      const cacheName = `utapick-v-${cacheVersion}`;
      const appShellAssets = Array.from(assetSet);

      const swSource = `const CACHE_NAME = ${JSON.stringify(cacheName)};

const APP_SHELL_ASSETS = ${JSON.stringify(appShellAssets, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // GitHub Pages の HTTP キャッシュに残った古いファイルを掴まないよう no-cache で取得
      await Promise.all(
        APP_SHELL_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: 'no-cache' }))
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  // ハッシュ付きビルド成果物・アイコンは Cache First で高速化
  if (
    url.pathname.includes('/assets/') ||
    url.pathname.includes('/icons/')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // アプリ本体（HTML / manifest 等）は Network First（no-cache）＋オフライン時キャッシュ
  // GitHub Pages に更新を上げたら確実に最新版が反映され、オフライン時はキャッシュから起動する
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        const networkResponse = await fetch(request, { cache: 'no-cache' });
        if (networkResponse && networkResponse.ok) {
          cache.put(request, networkResponse.clone());
          return networkResponse;
        }
      } catch {
        // オフライン時は下のキャッシュへフォールバック
      }

      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }

      if (request.mode === 'navigate') {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
      }

      return new Response('', { status: 503, statusText: 'Offline' });
    })
  );
});
`;

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: swSource,
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), pwaServiceWorkerPlugin()],
});
