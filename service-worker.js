/* DexCert : fonctionnement hors ligne.
   À chaque modification d'un fichier de l'appli, augmente le numéro de VERSION :
   c'est ce qui envoie la mise à jour aux téléphones déjà installés. */
const VERSION = '3.0.0';
const CACHE = 'dexcert-' + VERSION;
const FICHIERS = [
  './', 'index.html', 'style.css', 'script.js', 'assistant.js', 'manifest.json',
  'jspdf.umd.min.js', 'police-texte.woff2', 'police-titres.woff2',
  'police-pdf-400.ttf', 'police-pdf-700.ttf',
  'pdf.min.mjs', 'pdf.worker.min.mjs', 'jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
];
/* Lecture de texte : 4 Mo, gardés seulement après la première utilisation, dans un cache qui survit aux mises à jour. */
/* Texte reçu par « Partager » : gardé sur l'appareil le temps d'ouvrir la page d'import, jamais envoyé. */
const PARTAGE = 'dexcert-partage';
const CACHE_LECTURE = 'dexcert-lecture-1';
const LECTURE = ['tesseract.min.js', 'tesseract-worker.min.js', 'tesseract-core-simd-lstm.js', 'tesseract-core-simd-lstm.wasm', 'fra.traineddata.gz'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))));
});

// Seuls les anciens caches de DexCert sont effacés : d'autres applis peuvent partager la même adresse github.io.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('dexcert-') && n !== CACHE && n !== CACHE_LECTURE && n !== PARTAGE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'mettre-a-jour') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/partage')) {
    e.respondWith((async () => {
      try {
        const d = await e.request.formData(), f = d.get('fichier');
        const texte = f && f.size && f.size < 2097152 ? await f.text() : [d.get('titre'), d.get('texte'), d.get('lien')].filter(x => typeof x === 'string' && x).join('\n');
        await (await caches.open(PARTAGE)).put('partage', new Response(texte));
      } catch (err) { console.error(err); }
      return Response.redirect(new URL('./#/importer/partage', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const nom = url.pathname.split('/').pop();
  if (LECTURE.includes(nom)) {
    e.respondWith(caches.open(CACHE_LECTURE).then(async c => {
      const garde = await c.match(e.request);
      if (garde) return garde;
      const rep = await fetch(e.request);
      if (rep.ok) e.waitUntil(c.put(e.request, rep.clone()).catch(() => {}));
      return rep;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const cle = e.request.mode === 'navigate' && !/\.\w+$/.test(nom) ? 'index.html' : e.request;
    return (await c.match(cle, { ignoreSearch: true })) || fetch(e.request);
  }));
});
