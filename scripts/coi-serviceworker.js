/*! coi-serviceworker - Habilita Cross-Origin-Opener-Policy y Cross-Origin-Embedder-Policy
 *  en alojamientos estáticos (como GitHub Pages) para que SharedArrayBuffer y expo-sqlite (WASM/OPFS)
 *  funcionen desde la primera visita sin configurar cabeceras en el servidor.
 */
if (typeof window === 'undefined') {
  // self.__PRECACHE lo inyecta scripts/postprocess-pages.mjs al exportar: { version, files[] }.
  const PRECACHE = self.__PRECACHE || { version: 'dev', files: [] };
  const CACHE = 'cie11-' + PRECACHE.version;

  const withIsolation = (response) => {
    if (!response || response.status === 0) return response;
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };

  self.addEventListener('install', (event) => {
    event.waitUntil(
      (async () => {
        if (PRECACHE.files.length) {
          const cache = await caches.open(CACHE);
          // Descarga de a una para no saturar la red con la base de 30 MB.
          for (const url of PRECACHE.files) {
            if (!(await cache.match(url))) await cache.add(new Request(url, { cache: 'reload' }));
          }
        }
        await self.skipWaiting();
      })()
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      (async () => {
        const names = await caches.keys();
        await Promise.all(
          names.filter((n) => n.startsWith('cie11-') && n !== CACHE).map((n) => caches.delete(n))
        );
        await self.clients.claim();
      })()
    );
  });

  self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
    if (request.method !== 'GET') return;

    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const url = new URL(request.url);
        const sameOrigin = url.origin === self.location.origin;
        if (sameOrigin) {
          let hit = await cache.match(request, { ignoreSearch: true });
          if (!hit && request.mode === 'navigate') {
            hit = await cache.match(new URL('./', self.location.href).href);
          }
          if (hit) return withIsolation(hit);
        }
        try {
          return withIsolation(await fetch(request));
        } catch (err) {
          if (request.mode === 'navigate') {
            const fallback = await cache.match(new URL('./', self.location.href).href);
            if (fallback) return withIsolation(fallback);
          }
          throw err;
        }
      })()
    );
  });
} else {
  (() => {
    const RELOAD_KEY = 'cie11_coi_reloaded';

    if (window.crossOriginIsolated) {
      try {
        window.sessionStorage.removeItem(RELOAD_KEY);
      } catch {
        // Ignorar si sessionStorage está restringido
      }
      return;
    }

    if (!window.isSecureContext || !('serviceWorker' in navigator)) {
      return;
    }

    const triggerReloadOnce = () => {
      if (window.crossOriginIsolated) return;
      try {
        if (window.sessionStorage.getItem(RELOAD_KEY) === '1') return;
        window.sessionStorage.setItem(RELOAD_KEY, '1');
      } catch {
        // Continuar con reload único
      }
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', triggerReloadOnce);

    const currentScript = document.currentScript;
    const swUrl = currentScript && currentScript.src ? currentScript.src : './coi-serviceworker.js';

    navigator.serviceWorker
      .register(swUrl)
      .then((registration) => {
        if (registration.active && !window.crossOriginIsolated) {
          triggerReloadOnce();
          return;
        }
        const worker = registration.installing || registration.waiting;
        if (worker) {
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated') {
              triggerReloadOnce();
            }
          });
        }
      })
      .catch((err) => {
        console.warn('No se pudo registrar coi-serviceworker:', err);
      });
  })();
}
