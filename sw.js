// Blick in die Sterne. Offline-Speicher.
// © 2026 Thorsten Kleinschmidt. Alle Rechte vorbehalten.
//
// Beim ersten Laden legt dieser Service Worker alle Dateien der Anwendung in den Speicher des Browsers.
// Danach kommt jede Anfrage aus dem Speicher (cache first), das Netz wird nicht mehr gebraucht.
//
// Update: VERSION erhöhen (gleich wie P.version in index.html). Der Browser bemerkt die geänderte Datei beim nächsten
// Start mit Internet, legt einen neuen Speicher an, löscht den alten und die Anwendung lädt sich am Anfang neu.

const VERSION = '2026-12-02.5';
const PREFIX = 'blick-in-die-sterne-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './symbole/symbol-180.png',
  './symbole/symbol-192.png',
  './symbole/symbol-512.png',
];

// Einrichten: alles frisch vom Server holen, am Zwischenspeicher des Browsers vorbei. Fehlt eine Datei, gilt der Speicher als nicht angelegt.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Übernehmen: ältere Speicher dieser Anwendung löschen, offene Seiten sofort bedienen.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Ausliefern: immer und nur aus dem Speicher. Jeder Seitenaufruf bekommt index.html, gleich mit welchen Adressparametern.
// Was nicht im Speicher liegt (etwa ein vom Browser erfragtes favicon.ico), gibt es nicht. Ans Netz geht von hier aus nichts.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(cache =>
      (request.mode === 'navigate' ? cache.match('./index.html') : cache.match(request, { ignoreSearch: true }))
        .then(hit => hit || new Response('', { status: 404, statusText: 'Nicht im Offline-Speicher' }))
    )
  );
});
