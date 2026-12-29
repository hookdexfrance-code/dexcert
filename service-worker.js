/* DexCert : fonctionnement hors ligne.
   À chaque modification d'un fichier de l'appli, augmente le numéro de VERSION :
   c'est ce qui envoie la mise à jour aux téléphones déjà installés. */
const VERSION = '1.0.0';
const CACHE = 'dexcert-' + VERSION;
const FICHIERS = [
  './', 'index.html', 'style.css', 'script.js', 'manifest.json',
  'jspdf.umd.min.js', 'police-texte.woff2', 'police-titres.woff2',
  'police-pdf-400.ttf', 'police-pdf-700.ttf',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))));
});

// Seuls les anciens caches de DexCert sont effacés : d'autres applis peuvent partager la même adresse github.io.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('dexcert-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'mettre-a-jour') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const cle = e.request.mode === 'navigate' ? 'index.html' : e.request;
    return (await c.match(cle, { ignoreSearch: true })) || fetch(e.request);
  }));
});
