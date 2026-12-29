/* DexCert : portefeuille personnel de certifications.
   Aucun serveur, aucune clé : tout est enregistré dans IndexedDB, sur l'appareil. */
'use strict';

/* ---------- Thème (appliqué avant l'affichage) ---------- */
const memoire = {
  lire(cle) { try { return localStorage.getItem('dexcert-' + cle); } catch { return null; } },
  ecrire(cle, v) { try { localStorage.setItem('dexcert-' + cle, v); } catch { /* stockage bloqué : sans gravité */ } }
};
function appliquerTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'clair' ? '#E6EEED' : '#0F2329');
}
appliquerTheme(memoire.lire('theme') === 'clair' ? 'clair' : 'sombre');

/* ---------- Listes de référence ---------- */
const DOMAINES = {
  ia: 'Intelligence artificielle', informatique: 'Informatique', programmation: 'Programmation',
  energie: 'Énergie', hydrogene: 'Hydrogène', environnement: 'Environnement et climat',
  sciences: 'Sciences', ingenierie: 'Ingénierie', projet: 'Gestion de projet', autres: 'Autres'
};
const TYPES = {
  badge: 'Badge numérique', certificat: 'Certificat de formation', attestation: 'Attestation de réussite',
  diplome: 'Diplôme', pro: 'Certification professionnelle'
};
const STATUTS = { afaire: 'À faire', encours: 'En cours', terminee: 'Terminée', abandonnee: 'Abandonnée' };
const ICONE_STATUT = { afaire: 'formation', encours: 'encours', terminee: 'ok', abandonnee: 'croix' };
const FORMATS = {
  'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif'
};
const Mo = 1024 * 1024;
const TAILLE_MAX = 10 * Mo;          // par justificatif
const TAILLE_MAX_IMPORT = 400 * Mo;  // fichier de sauvegarde

/* Icônes Lucide (licence ISC) */
const ICONES = {
  accueil: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  formation: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  cv: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M16 22a4 4 0 0 0-8 0"/><circle cx="12" cy="15" r="3"/>',
  reglages: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  lune: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  retour: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  poubelle: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  crayon: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  telecharger: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  importer: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  externe: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  horloge: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  ok: '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  recherche: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  badge: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="m16 9-5.5 5.5L8 12"/>',
  certificat: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  attestation: '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  diplome: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
  pro: '<path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13"/><path d="M20 15.5a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z"/><path d="M5 22h14"/>',
  ia: '<path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"/><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"/><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77"/><path d="M18 18a4 4 0 0 0 2-7.465"/><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"/><path d="M6 18a4 4 0 0 1-2-7.465"/><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77"/>',
  informatique: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  programmation: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
  energie: '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
  hydrogene: '<circle cx="12" cy="12" r="1"/><path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5"/><path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5"/>',
  environnement: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
  sciences: '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',
  ingenierie: '<path d="m12.99 6.74 1.93 3.44"/><path d="M19.136 12a10 10 0 0 1-14.271 0"/><path d="m21 21-2.16-3.84"/><path d="m3 21 8.02-14.26"/><circle cx="12" cy="5" r="2"/>',
  projet: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/>',
  autres: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  fichier: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  encours: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  croix: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  trombone: '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
};

/* ---------- Petits outils ---------- */
const $ = (s, racine = document) => racine.querySelector(s);
const nouvelId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
const aujourdhui = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const sansAccent = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const pluriel = (n, un, plusieurs = un + 's') => `${nombre(n)} ${Math.abs(n) >= 2 ? plusieurs : un}`;
const nombre = n => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(n);
const prix = n => n === null ? '' : n === 0 ? 'Gratuit' : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
const poids = o => o >= Mo ? nombre(Math.round(o / Mo * 10) / 10) + ' Mo' : Math.max(1, Math.round(o / 1024)) + ' Ko';
const dateFr = d => d ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z')) : '';
const periode = f => f.debut && f.fin ? (f.debut === f.fin ? dateFr(f.debut) : `Du ${dateFr(f.debut)} au ${dateFr(f.fin)}`)
  : f.debut ? `Depuis le ${dateFr(f.debut)}` : f.fin ? `Jusqu'au ${dateFr(f.fin)}` : '';
function dateValide(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s && +s.slice(0, 4) >= 1900;
}
function lienSur(s) {
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; }
}

/* Gabarit HTML : toute valeur insérée est neutralisée, sauf si elle vient elle-même de html``. */
class Sur { constructor(s) { this.s = s; } toString() { return this.s; } }
const brut = s => new Sur(s);
const echappe = v => v instanceof Sur ? v.s : Array.isArray(v) ? v.map(echappe).join('')
  : v === null || v === undefined || v === false ? '' : String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const html = (t, ...v) => new Sur(t.reduce((a, s, i) => a + echappe(v[i - 1]) + s));
const icone = (nom, classe = '') => brut(`<svg class="icone ${classe}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nom]}</svg>`);

/* ---------- Sceau : un motif guilloché unique, calculé à partir du justificatif ---------- */
function hasard(texte) {
  let h = 2166136261;
  for (const c of String(texte)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
function anneau(rayon, ampli, petales, lignes, classe) {
  let sortie = '';
  const pas = Math.max(90, petales * 14);
  for (let l = 0; l < lignes; l++) {
    const phase = l / lignes * Math.PI * 2;
    let d = '';
    for (let i = 0; i < pas; i++) {
      const a = i / pas * Math.PI * 2, r = rayon + ampli * Math.sin(petales * a + phase);
      d += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1);
    }
    sortie += `<path class="${classe}" pathLength="1" d="${d}Z"/>`;
  }
  return sortie;
}
function sceau(j, classe = 'sceau') {
  const h = hasard(j.id + j.titre), p = 5 + Math.floor(h() * 7), q = 7 + Math.floor(h() * 9);
  return brut(`<svg class="${classe} t-${j.type}" viewBox="-50 -50 100 100" aria-hidden="true">` +
    anneau(38, 6 + h() * 4, p, 4, 'trace-fine') + anneau(22, 5 + h() * 5, q, 3, 'trace-fine') + '</svg>');
}
function sceauPortefeuille(liste) {
  const montres = liste.slice(-12), n = montres.length;
  let s = '<circle class="pointille" r="94"/>';
  if (!n) s += '<circle class="pointille" r="72"/><circle class="pointille" r="50"/>';
  montres.forEach((j, i) => {
    const h = hasard(j.id + j.titre), larg = 58 / Math.max(n, 2);
    s += `<g class="t-${j.type}">${anneau(88 - larg * (i + .5), Math.min(larg * .75, 13), 6 + Math.floor(h() * 9), n > 6 ? 4 : 6, 'trace')}</g>`;
  });
  const nb = liste.length;
  return html`<svg viewBox="-100 -100 200 200" role="img" aria-label="Sceau du portefeuille : ${pluriel(nb, 'justificatif')}" class="${dejaDessine ? '' : 'se-dessine'}">${brut(s)}<text class="nombre" y="12">${nb}</text></svg>`;
}
let dejaDessine = false;

/* ---------- Base de données locale ---------- */
let bdd = null;
const etat = { formations: [], justificatifs: [], reglages: { nom: '', contact: '', exclus: [], derniereSauvegarde: '' } };

function ouvrirBase() {
  return new Promise((ok, non) => {
    if (!('indexedDB' in window)) return non(new Error('IndexedDB absent'));
    const r = indexedDB.open('dexcert', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('formations', { keyPath: 'id' });
      r.result.createObjectStore('justificatifs', { keyPath: 'id' });
      r.result.createObjectStore('fichiers', { keyPath: 'id' });
      r.result.createObjectStore('reglages', { keyPath: 'id' });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => non(r.error);
    r.onblocked = () => non(new Error('Base bloquée par un autre onglet'));
  });
}
/* Une seule transaction par opération : tout est enregistré, ou rien. */
function ecrire(travail) {
  return new Promise((ok, non) => {
    const t = bdd.transaction(['formations', 'justificatifs', 'fichiers', 'reglages'], 'readwrite');
    t.oncomplete = ok;
    t.onabort = t.onerror = () => non(t.error || new Error('Enregistrement annulé'));
    try { travail(n => t.objectStore(n)); } catch (e) { t.abort(); non(e); }
  });
}
function lire(magasin, id) {
  return new Promise((ok, non) => {
    const m = bdd.transaction(magasin).objectStore(magasin), r = id === undefined ? m.getAll() : m.get(id);
    r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error);
  });
}
async function recharger() {
  const [f, j, r] = await Promise.all([lire('formations'), lire('justificatifs'), lire('reglages', 'general')]);
  const cle = x => x.date || x.fin || x.debut || '';
  etat.formations = f.sort((a, b) => cle(b).localeCompare(cle(a)) || b.cree - a.cree);
  etat.justificatifs = j.sort((a, b) => cle(b).localeCompare(cle(a)) || b.cree - a.cree);
  if (r) etat.reglages = { ...etat.reglages, ...r };
}
const enregistrerReglages = () => ecrire(m => m('reglages').put({ ...etat.reglages, id: 'general' }));

function messageErreur(e) {
  if (e?.message?.startsWith('!')) return e.message.slice(1);
  console.error(e);
  if (e?.name === 'QuotaExceededError') return "Plus assez de place sur l'appareil. Rien n'a été modifié. Libère de l'espace ou choisis un fichier plus léger.";
  if (e?.name === 'InvalidStateError') return "La connexion à la base a été coupée. Recharge l'application puis recommence.";
  return "L'enregistrement a échoué, rien n'a été modifié. Recharge l'application puis recommence.";
}
const refus = texte => new Error('!' + texte);

function exemples() {
  const base = { emetteur: '', debut: '', fin: '', duree: null, langue: '', prix: null, typePreuve: 'aucune', competences: [], demo: true, cree: Date.now() };
  return [
    { ...base, id: 'demo-net-zero-101', nom: 'Net Zero 101', organisme: 'UNU-IAS', domaine: 'environnement', statut: 'terminee', description: 'Exemple de démonstration : formation étudiée, justificatif non obtenu.' },
    { ...base, id: 'demo-generative-ai', nom: 'Generative AI Fundamentals', organisme: 'Google Cloud', domaine: 'ia', statut: 'afaire', description: 'Exemple de démonstration : formation à faire, badge non obtenu.' }
  ];
}

/* ---------- Règles métier ---------- */
const vraies = () => etat.formations.filter(f => !f.demo);
const preuvesDe = id => etat.justificatifs.filter(j => j.formationId === id);
const trouverF = id => etat.formations.find(f => f.id === id);
const trouverJ = id => etat.justificatifs.find(j => j.id === id);
function etatPreuve(f) {
  const p = preuvesDe(f.id);
  if (p.length) return p.map(j => TYPES[j.type]).join(', ');
  return f.typePreuve === 'aucune' ? 'Aucun justificatif obtenu' : `${TYPES[f.typePreuve]} déclaré, justificatif à ajouter`;
}

/* ---------- Annonces et dialogues ---------- */
function annoncer(texte, bouton, action) {
  const d = document.createElement('div');
  d.className = 'annonce';
  d.append(Object.assign(document.createElement('span'), { textContent: texte }));
  if (bouton) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: bouton });
    b.onclick = () => { d.remove(); action(); };
    d.append(b);
  }
  $('#annonces').replaceChildren(d);
  if (!bouton) setTimeout(() => d.remove(), 5000);
}
/* choix : [[valeur, libellé, classe]] ; renvoie la valeur choisie, ou null si on ferme. */
function demander(titre, corps, choix, classe = '') {
  const d = $('#dialogue');
  if (d.open) d.close();
  d.className = classe;
  d.innerHTML = html`<h2 id="dialogue-titre" class="${classe === 'image' ? 'cache' : ''}">${titre}</h2>${corps}
    <div class="actions">${choix.map(([v, l, c]) => html`<button type="button" class="bouton ${c || ''}" value="${v}">${l}</button>`)}</div>`;
  return new Promise(ok => {
    let valeur = null;
    d.onclick = e => {
      const b = e.target.closest('button[value]');
      if (b) { valeur = b.value; d.close(); } else if (e.target === d) d.close();
    };
    d.onclose = () => { d.onclose = null; ok(valeur); };
    d.showModal();
    $('button[value=""]', d)?.focus();
  });
}
const confirmer = (titre, texte, action) => demander(titre, html`<p>${texte}</p>`, [['', 'Annuler'], ['oui', action, 'danger']]).then(v => v === 'oui');

/* ---------- Fichiers ---------- */
async function typeReel(blob) {
  const o = new Uint8Array(await blob.slice(0, 16).arrayBuffer()), t = String.fromCharCode(...o);
  if (t.startsWith('%PDF')) return 'application/pdf';
  if (t.startsWith('\x89PNG')) return 'image/png';
  if (t.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP') return 'image/webp';
  if (t.startsWith('GIF8')) return 'image/gif';
  return '';
}
function chargerImage(blob) {
  return new Promise((ok, non) => {
    const u = URL.createObjectURL(blob), i = new Image();
    i.onload = () => ok({ i, fin: () => URL.revokeObjectURL(u) });
    i.onerror = () => { URL.revokeObjectURL(u); non(refus("Cette image est illisible ou abîmée. Choisis-en une autre.")); };
    i.src = u;
  });
}
async function redessiner(blob, cote, type, qualite) {
  const { i, fin } = await chargerImage(blob);
  try {
    const k = Math.min(1, cote / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const x = c.getContext('2d');
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(i, 0, 0, c.width, c.height);
    return c;
  } finally { fin(); }
}
async function preparerFichier(fichier) {
  const type = await typeReel(fichier);
  if (!type) throw refus('Format non pris en charge. Choisis un PDF ou une image PNG, JPG, WebP ou GIF.');
  if (fichier.size > 60 * Mo || (type === 'application/pdf' && fichier.size > TAILLE_MAX))
    throw refus(`Ce fichier pèse ${poids(fichier.size)}, la limite est de ${poids(TAILLE_MAX)}. Choisis une version plus légère.`);
  let blob = new Blob([fichier], { type }), nom = fichier.name || 'justificatif.' + FORMATS[type], vignette = '', reduit = false, final = type;
  if (type !== 'application/pdf') {
    if (blob.size > TAILLE_MAX) {
      const c = await redessiner(blob, 2600, 'image/jpeg');
      blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
      if (!blob || blob.size > TAILLE_MAX) throw refus('Cette image est trop lourde, même réduite. Choisis-en une plus légère.');
      final = 'image/jpeg'; nom = nom.replace(/\.\w+$/, '') + '.jpg'; reduit = true;
    }
    vignette = (await redessiner(blob, 160)).toDataURL('image/png');
  }
  return { fichier: { id: nouvelId(), nom, type: final, taille: blob.size, blob }, vignette, reduit };
}
function telecharger(blob, nom) {
  const u = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: u, download: nom });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
const enBase64 = blob => new Promise((ok, non) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => non(r.error);
  r.readAsDataURL(blob);
});
function depuisBase64(s, type) {
  const b = atob(s), o = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
  return new Blob([o], { type });
}

/* ---------- Sauvegarde et restauration ---------- */
async function exporter() {
  const morceaux = [`{"application":"DexCert","format":1,"exporteLe":${JSON.stringify(new Date().toISOString())},"formations":${JSON.stringify(etat.formations)},"justificatifs":${JSON.stringify(etat.justificatifs)},"reglages":${JSON.stringify({ nom: etat.reglages.nom, contact: etat.reglages.contact, exclus: etat.reglages.exclus })},"fichiers":[`];
  let premier = true;
  for (const j of etat.justificatifs) {
    if (!j.fichierId) continue;
    const f = await lire('fichiers', j.fichierId);
    if (!f) throw refus(`Le fichier de « ${j.titre} » est introuvable sur l'appareil. Rouvre ce justificatif et ajoute-le à nouveau avant d'exporter.`);
    morceaux.push((premier ? '' : ',') + JSON.stringify({ id: f.id, nom: f.nom, type: f.type }).slice(0, -1) + ',"donnees":"', await enBase64(f.blob), '"}');
    premier = false;
  }
  morceaux.push(']}');
  telecharger(new Blob(morceaux, { type: 'application/json' }), `dexcert-sauvegarde-${aujourdhui()}.json`);
  etat.reglages.derniereSauvegarde = aujourdhui();
  await enregistrerReglages();
}

/* Contrôle complet du fichier avant de toucher à la base. */
async function lireSauvegarde(fichier) {
  if (fichier.size > TAILLE_MAX_IMPORT) throw refus(`Ce fichier pèse ${poids(fichier.size)}, la limite est de ${poids(TAILLE_MAX_IMPORT)}.`);
  let d;
  try { d = JSON.parse(await fichier.text()); } catch { throw refus("Ce fichier n'est pas une sauvegarde lisible : il est abîmé ou incomplet."); }
  if (d?.application !== 'DexCert' || !Array.isArray(d.formations) || !Array.isArray(d.justificatifs) || !Array.isArray(d.fichiers)) throw refus("Ce fichier n'est pas une sauvegarde DexCert.");
  if (d.format !== 1) throw refus('Cette sauvegarde vient d\'une version plus récente de DexCert. Mets l\'application à jour puis recommence.');

  const pb = (ou, quoi) => { throw refus(`Sauvegarde refusée : ${ou}, ${quoi}. Rien n'a été modifié.`); };
  const id = (v, ou) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : pb(ou, 'identifiant incorrect');
  const texte = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const requis = (v, max, ou, champ) => texte(v, max).trim() || pb(ou, `${champ} manquant`);
  const date = (v, ou) => !v ? '' : typeof v === 'string' && dateValide(v) ? v : pb(ou, 'date incorrecte');
  const parmi = (v, liste, ou, champ) => typeof v === 'string' && Object.hasOwn(liste, v) ? v : pb(ou, `${champ} inconnu`);
  const nb = (v, ou) => v === null || v === undefined || v === '' ? null : typeof v === 'number' && isFinite(v) && v >= 0 ? v : pb(ou, 'nombre incorrect');
  const mots = v => Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 200)).slice(0, 60) : [];
  const cree = v => typeof v === 'number' && isFinite(v) ? v : Date.now();
  const unique = (liste, nom) => { if (new Set(liste.map(x => x.id)).size !== liste.length) pb(nom, 'identifiants en double'); };

  const formations = d.formations.map((f, i) => {
    const ou = `formation n° ${i + 1}`; if (!f || typeof f !== 'object') pb(ou, 'contenu illisible');
    return {
      id: id(f.id, ou), nom: requis(f.nom, 200, ou, 'nom'), organisme: requis(f.organisme, 200, ou, 'organisme'), emetteur: texte(f.emetteur, 200),
      description: texte(f.description, 4000), domaine: parmi(f.domaine, DOMAINES, ou, 'domaine'), debut: date(f.debut, ou), fin: date(f.fin, ou),
      duree: nb(f.duree, ou), langue: texte(f.langue, 80), prix: nb(f.prix, ou), typePreuve: parmi(f.typePreuve, { aucune: 1, ...TYPES }, ou, 'type de preuve'),
      statut: parmi(f.statut, STATUTS, ou, 'statut'), competences: mots(f.competences), demo: f.demo === true, cree: cree(f.cree)
    };
  });
  unique(formations, 'formations');
  const fichiers = d.fichiers.map((f, i) => {
    const ou = `fichier n° ${i + 1}`; if (!f || typeof f !== 'object') pb(ou, 'contenu illisible');
    const type = parmi(f.type, FORMATS, ou, 'format'); let blob;
    try { blob = depuisBase64(f.donnees, type); } catch { pb(ou, 'contenu abîmé'); }
    if (blob.size > TAILLE_MAX) pb(ou, 'trop volumineux');
    return { id: id(f.id, ou), nom: requis(f.nom, 200, ou, 'nom'), type, taille: blob.size, blob };
  });
  unique(fichiers, 'fichiers');
  for (const [i, f] of fichiers.entries()) if (await typeReel(f.blob) !== f.type) pb(`fichier n° ${i + 1}`, 'contenu différent du format annoncé');
  const idsF = new Set(formations.map(f => f.id)), idsFic = new Set(fichiers.map(f => f.id));
  const justificatifs = d.justificatifs.map((j, i) => {
    const ou = `justificatif n° ${i + 1}`; if (!j || typeof j !== 'object') pb(ou, 'contenu illisible');
    if (j.fichierId && !idsFic.has(j.fichierId)) pb(ou, 'fichier joint absent');
    return {
      id: id(j.id, ou), type: parmi(j.type, TYPES, ou, 'type'), titre: requis(j.titre, 200, ou, 'titre'), emetteur: requis(j.emetteur, 200, ou, 'organisme'),
      date: date(j.date, ou) || pb(ou, 'date manquante'), domaine: parmi(j.domaine, DOMAINES, ou, 'domaine'), formationId: idsF.has(j.formationId) ? j.formationId : null,
      lien: lienSur(j.lien), reference: texte(j.reference, 200), description: texte(j.description, 4000), competences: mots(j.competences),
      fichierId: j.fichierId || null, vignette: typeof j.vignette === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(j.vignette) ? j.vignette : '', cree: cree(j.cree)
    };
  });
  unique(justificatifs, 'justificatifs');
  const r = d.reglages && typeof d.reglages === 'object' ? d.reglages : {};
  return { formations, justificatifs, fichiers, reglages: { nom: texte(r.nom, 120), contact: texte(r.contact, 200), exclus: Array.isArray(r.exclus) ? r.exclus.filter(x => typeof x === 'string') : [] } };
}
async function restaurer(s, remplacer) {
  await ecrire(m => {
    if (remplacer) for (const n of ['formations', 'justificatifs', 'fichiers']) m(n).clear();
    else for (const j of s.justificatifs) { // fusion : retirer l'ancien fichier d'un justificatif écrasé
      const ancien = trouverJ(j.id);
      if (ancien?.fichierId && ancien.fichierId !== j.fichierId) m('fichiers').delete(ancien.fichierId);
    }
    for (const n of ['formations', 'justificatifs', 'fichiers']) for (const x of s[n]) m(n).put(x);
    const a = etat.reglages;
    m('reglages').put({
      id: 'general', derniereSauvegarde: a.derniereSauvegarde,
      ...(remplacer ? s.reglages : { nom: a.nom || s.reglages.nom, contact: a.contact || s.reglages.contact, exclus: [...new Set([...a.exclus, ...s.reglages.exclus])] })
    });
  });
  await recharger();
}

/* ---------- Éléments d'interface ---------- */
const etiquetteStatut = s => html`<span class="etat s-${s}">${icone(ICONE_STATUT[s])}${STATUTS[s]}</span>`;
const marqueDemo = brut('<span class="demo">Exemple de démonstration</span>');
const carteFormation = f => html`<li><a class="carte" href="#/formation/${f.id}">
  <span class="vignette"><span class="rond">${icone(f.domaine)}</span></span>
  <div><h3>${f.nom}</h3><p>${f.organisme}</p>
  <div class="puces">${etiquetteStatut(f.statut)}<span class="doux">${etatPreuve(f)}</span></div>
  ${f.demo && html`<div class="puces">${marqueDemo}</div>`}</div></a></li>`;
const carteJustificatif = j => html`<li><a class="carte" href="#/justificatif/${j.id}">
  <span class="vignette">${j.vignette ? html`<img src="${j.vignette}" alt="">` : sceau(j)}</span>
  <div><h3>${j.titre}</h3><p>${j.emetteur}</p>
  <div class="puces"><span class="etat t-${j.type}">${icone(j.type)}${TYPES[j.type]}</span><span class="doux">${dateFr(j.date)}</span></div></div></a></li>`;
const options = (liste, choisi, vide) => html`${vide !== undefined && html`<option value="">${vide}</option>`}${Object.entries(liste).map(([v, l]) => html`<option value="${v}" ${v === choisi && brut('selected')}>${l}</option>`)}`;
const infos = lignes => html`<dl class="infos">${lignes.filter(l => l[1]).map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>`;

/* ---------- Pages ---------- */
function pageAccueil() {
  const js = etat.justificatifs, fs = vraies(), nb = t => js.filter(j => j.type === t).length;
  const finies = fs.filter(f => f.statut === 'terminee'), heures = finies.reduce((s, f) => s + (f.duree || 0), 0);
  const encours = etat.formations.filter(f => f.statut === 'encours');
  const recents = [...js].sort((a, b) => b.cree - a.cree).slice(0, 4);
  const demos = etat.formations.length - fs.length;
  const autres = [nb('attestation') && pluriel(nb('attestation'), 'attestation de réussite', 'attestations de réussite'), nb('pro') && pluriel(nb('pro'), 'certification professionnelle', 'certifications professionnelles')].filter(Boolean);
  const compteur = (n, texte, type, lien) => html`<a class="compteur" href="${lien}" ${type && html`data-filtre="${type}"`}><span class="${type && 't-' + type}">${icone(type || 'formation')}</span><strong>${n}</strong><span>${texte}</span></a>`;
  const page = html`
  <h1 class="cache" tabindex="-1">Tableau de bord</h1>
  <div class="tableau">
    <section class="sceau-hero">${sceauPortefeuille([...js].reverse())}
      <p class="doux">${js.length ? `${js.length > 1 ? 'justificatifs obtenus' : 'justificatif obtenu'}` : 'Ton sceau se dessine à chaque justificatif obtenu.'}</p></section>
    <section aria-label="Chiffres clés">
      <div class="compteurs">
        ${compteur(nb('badge'), nb('badge') > 1 ? 'Badges' : 'Badge', 'badge', '#/justificatifs')}
        ${compteur(nb('certificat'), nb('certificat') > 1 ? 'Certificats' : 'Certificat', 'certificat', '#/justificatifs')}
        ${compteur(nb('diplome'), nb('diplome') > 1 ? 'Diplômes' : 'Diplôme', 'diplome', '#/justificatifs')}
        <div class="duo">
          <a class="compteur" href="#/formations" data-filtre="terminee"><span class="doux">${icone('formation')}</span><strong>${finies.length}</strong><span>${finies.length > 1 ? 'Formations terminées' : 'Formation terminée'}</span></a>
          <div class="compteur"><span class="doux">${icone('horloge')}</span><strong>${nombre(heures)} h</strong><span>de formation terminée</span></div>
        </div>
      </div>
      ${autres.length > 0 && html`<p class="aussi petit doux">Et aussi : ${autres.join(', ')}.</p>`}
      ${demos > 0 && html`<p class="aussi petit doux">Les exemples de démonstration ne sont pas comptés.</p>`}
      <div class="actions"><a class="bouton fort" href="#/justificatif/nouveau">${icone('plus')}Ajouter un justificatif</a><a class="bouton" href="#/formation/nouvelle">${icone('plus')}Ajouter une formation</a></div>
    </section>
  </div>
  <section class="bloc"><h2>Formations en cours</h2>
    ${encours.length ? html`<ul class="liste">${encours.map(carteFormation)}</ul>` : html`<p class="doux">Aucune formation en cours.</p>`}</section>
  <section class="bloc"><h2>Dernières certifications ajoutées</h2>
    ${recents.length ? html`<ul class="liste">${recents.map(carteJustificatif)}</ul>` : html`<p class="doux">Rien pour l'instant. Ajoute un badge, un certificat ou un diplôme que tu as déjà obtenu.</p>`}</section>`;
  if (js.length) setTimeout(() => { dejaDessine = true; });
  return page;
}

const filtres = { f: { q: '', domaine: '', choix: '' }, j: { q: '', domaine: '', choix: '' } };
function pageListe(genre) {
  const estF = genre === 'f', x = filtres[genre], tout = estF ? etat.formations : etat.justificatifs;
  const nouveau = estF ? '#/formation/nouvelle' : '#/justificatif/nouveau';
  return html`<div class="ligne-titre"><h1 tabindex="-1">${estF ? 'Formations' : 'Justificatifs'}</h1><a class="bouton fort" href="${nouveau}">${icone('plus')}Ajouter</a></div>
  ${tout.length ? html`<div class="filtres" data-genre="${genre}">
    <div class="cherche">${icone('recherche')}<input type="search" name="q" value="${x.q}" placeholder="Rechercher" aria-label="Rechercher" enterkeyhint="search"></div>
    <select name="domaine" aria-label="Catégorie">${options(DOMAINES, x.domaine, 'Toutes catégories')}</select>
    <select name="choix" aria-label="${estF ? 'Statut' : 'Type'}">${options(estF ? STATUTS : TYPES, x.choix, estF ? 'Tous statuts' : 'Tous types')}</select></div>
  <div id="resultats">${resultats(genre)}</div>`
    : html`<div class="vide bloc"><p>${estF ? 'Aucune formation enregistrée. Note ici celles que tu veux faire, que tu suis ou que tu as terminées.' : 'Aucun justificatif enregistré. Ajoute ici seulement ce que tu as réellement obtenu : badge, certificat, attestation, diplôme ou certification professionnelle.'}</p></div>`}`;
}
function resultats(genre) {
  const x = filtres[genre], estF = genre === 'f', q = sansAccent(x.q).split(/\s+/).filter(Boolean);
  const liste = (estF ? etat.formations : etat.justificatifs).filter(e => {
    if (x.domaine && e.domaine !== x.domaine) return false;
    if (x.choix && (estF ? e.statut : e.type) !== x.choix) return false;
    const t = sansAccent([e.nom, e.titre, e.organisme, e.emetteur, e.description, e.langue, e.reference, DOMAINES[e.domaine], TYPES[e.type], STATUTS[e.statut], ...e.competences].filter(Boolean).join(' '));
    return q.every(m => t.includes(m));
  });
  const actif = x.q || x.domaine || x.choix;
  return html`<div class="ligne-titre"><p class="doux petit" role="status">${pluriel(liste.length, estF ? 'formation' : 'justificatif')}</p>${actif && html`<button type="button" class="bouton" data-action="vider-filtres" data-genre="${genre}">Effacer les filtres</button>`}</div>
  ${liste.length ? html`<ul class="liste bloc-liste">${liste.map(estF ? carteFormation : carteJustificatif)}</ul>` : html`<p class="vide">Aucun résultat avec ces filtres.</p>`}`;
}

const introuvable = (texte, lien) => html`<h1 tabindex="-1">Introuvable</h1><p class="bloc">${texte}</p><div class="actions"><a class="bouton" href="${lien}">Retour à la liste</a></div>`;

function pageFormation(id) {
  const f = trouverF(id);
  if (!f) return introuvable("Cette formation n'existe pas ou a été supprimée.", '#/formations');
  const p = preuvesDe(id);
  return html`<a class="retour" href="#/formations">${icone('retour')}Formations</a>
  <div class="fiche-tete">${f.demo && html`<div>${marqueDemo}</div>`}<h1 tabindex="-1">${f.nom}</h1><p class="doux">${f.organisme}</p><div>${etiquetteStatut(f.statut)}</div></div>
  ${f.description && html`<p class="bloc pre">${f.description}</p>`}
  ${infos([['Preuve obtenue', etatPreuve(f)], ['Justificatif délivré par', f.emetteur], ['Catégorie', DOMAINES[f.domaine]], ['Dates', periode(f)], ['Durée', f.duree !== null && nombre(f.duree) + ' h'], ['Langue', f.langue], ['Prix', prix(f.prix)], ['Compétences acquises', f.competences.join(', ')]])}
  ${f.demo ? html`<p class="note demo-note">Cet exemple n'est ni compté ni mis dans le CV. Pour l'utiliser vraiment, modifie-le et décoche « Garder comme exemple ».</p>`
    : f.statut === 'terminee' && !p.length && html`<p class="note">Formation terminée, sans justificatif enregistré. Elle apparaît comme formation suivie, jamais comme un diplôme ou un certificat.</p>`}
  ${p.length > 0 && html`<section class="bloc"><h2>${p.length > 1 ? 'Justificatifs liés' : 'Justificatif lié'}</h2><ul class="liste">${p.map(carteJustificatif)}</ul></section>`}
  <div class="actions">${!f.demo && html`<a class="bouton ${p.length ? '' : 'fort'}" href="#/justificatif/nouveau/${id}">${icone('plus')}Ajouter le justificatif obtenu</a>`}
    <a class="bouton" href="#/formation/${id}/modifier">${icone('crayon')}Modifier</a>
    <button type="button" class="bouton danger" data-action="supprimer-formation" data-id="${id}">${icone('poubelle')}Supprimer</button></div>`;
}

function pageJustificatif(id) {
  const j = trouverJ(id);
  if (!j) return introuvable("Ce justificatif n'existe pas ou a été supprimé.", '#/justificatifs');
  const f = j.formationId && trouverF(j.formationId);
  if (j.fichierId) afficherFichier(j);
  return html`<a class="retour" href="#/justificatifs">${icone('retour')}Justificatifs</a>
  <div class="fiche-tete">${sceau(j, 'grand-sceau')}<h1 tabindex="-1">${j.titre}</h1><p class="doux">${j.emetteur}</p>
  <div class="etat t-${j.type}">${icone(j.type)}${TYPES[j.type]}</div></div>
  ${j.fichierId && html`<div id="zone-fichier"></div>`}
  ${j.description && html`<p class="bloc pre">${j.description}</p>`}
  ${infos([["Date d'obtention", dateFr(j.date)], ['Catégorie', DOMAINES[j.domaine]], ['Référence', j.reference], ['Formation liée', f && html`<a href="#/formation/${f.id}">${f.nom}</a>`], ['Compétences acquises', j.competences.join(', ')]])}
  ${!j.fichierId && !j.lien && html`<p class="note">Ni fichier ni lien de vérification : ajoute l'un des deux pour pouvoir prouver ce justificatif.</p>`}
  <div class="actions">${j.lien && html`<a class="bouton fort" href="${lienSur(j.lien)}" target="_blank" rel="noopener noreferrer">${icone('externe')}Vérifier en ligne</a>`}
    <a class="bouton" href="#/justificatif/${id}/modifier">${icone('crayon')}Modifier</a>
    <button type="button" class="bouton danger" data-action="supprimer-justificatif" data-id="${id}">${icone('poubelle')}Supprimer</button></div>
  <p class="petit doux aussi">Le motif du sceau est un dessin de DexCert. Seuls le document et le lien officiel ont valeur de preuve.</p>`;
}
let urlOuverte = '', fichierOuvert = null;
function libererFichier() { if (urlOuverte) URL.revokeObjectURL(urlOuverte); urlOuverte = ''; fichierOuvert = null; }
async function afficherFichier(j) {
  let f = null;
  try { f = await lire('fichiers', j.fichierId); } catch (e) { console.error(e); }
  const z = $('#zone-fichier');
  if (!z || !location.hash.startsWith('#/justificatif/' + j.id)) return;
  if (!f) { z.innerHTML = html`<p class="note">Le fichier joint est introuvable sur cet appareil. Ajoute-le à nouveau depuis « Modifier ».</p>`; return; }
  libererFichier();
  fichierOuvert = f; urlOuverte = URL.createObjectURL(f.blob);
  const pdf = f.type === 'application/pdf';
  z.innerHTML = html`${pdf ? html`<div class="fichier-pdf">${icone('fichier')}<span>${f.nom}<br><span class="petit doux">PDF, ${poids(f.taille)}</span></span></div>`
    : html`<button type="button" class="apercu" data-action="agrandir" aria-label="Agrandir l'image"><img src="${urlOuverte}" alt="Document : ${j.titre}"></button>`}
    <div class="actions">${pdf && html`<a class="bouton" href="${urlOuverte}" target="_blank" rel="noopener">${icone('externe')}Ouvrir le PDF</a>`}<button type="button" class="bouton" data-action="telecharger-fichier">${icone('telecharger')}Télécharger</button></div>`;
}

/* ---------- Formulaires ---------- */
let modifie = false, fichierChoisi = null, retirerFichier = false;
const champ = (nom, libelle, controle, aide) => html`<div class="champ"><label for="c-${nom}">${libelle}</label>${controle}${aide && html`<p class="aide" id="a-${nom}">${aide}</p>`}<p class="erreur" id="e-${nom}" hidden></p></div>`;
const saisie = (nom, libelle, valeur, o = {}) => champ(nom, libelle, html`<input id="c-${nom}" name="${nom}" type="${o.type || 'text'}" value="${valeur ?? ''}" maxlength="${o.max || 200}" ${o.requis && brut('required')} ${o.mode && html`inputmode="${o.mode}"`} ${o.liste && html`list="${o.liste}"`} ${o.exemple && html`placeholder="${o.exemple}"`} autocomplete="off" aria-describedby="${o.aide ? 'a-' + nom + ' ' : ''}e-${nom}">`, o.aide);
const zone = (nom, libelle, valeur, aide) => champ(nom, libelle, html`<textarea id="c-${nom}" name="${nom}" maxlength="4000" aria-describedby="${aide ? 'a-' + nom + ' ' : ''}e-${nom}">${valeur}</textarea>`, aide);
const choix = (nom, libelle, liste, valeur, vide, aide) => champ(nom, libelle, html`<select id="c-${nom}" name="${nom}" aria-describedby="${aide ? 'a-' + nom + ' ' : ''}e-${nom}">${options(liste, valeur, vide)}</select>`, aide);
const organismes = () => html`<datalist id="organismes">${[...new Set([...etat.formations.flatMap(f => [f.organisme, f.emetteur]), ...etat.justificatifs.map(j => j.emetteur)].filter(Boolean))].map(o => html`<option value="${o}">`)}</datalist>`;
const AIDE_COMP = 'Une par ligne. Écris seulement ce que tu sais vraiment faire : DexCert les recopie telles quelles dans le CV.';

function formFormation(id) {
  const f = id ? trouverF(id) : { nom: '', organisme: '', emetteur: '', description: '', domaine: '', debut: '', fin: '', duree: null, langue: '', prix: null, typePreuve: 'aucune', statut: 'afaire', competences: [] };
  if (!f) return introuvable("Cette formation n'existe pas ou a été supprimée.", '#/formations');
  const virgule = n => n === null ? '' : String(n).replace('.', ',');
  return html`<a class="retour" href="${id ? '#/formation/' + id : '#/formations'}">${icone('retour')}Annuler</a>
  <h1 tabindex="-1">${id ? 'Modifier la formation' : 'Nouvelle formation'}</h1>
  <form novalidate data-form="formation" data-id="${id || ''}">${organismes()}
    <fieldset><legend>La formation</legend>
      ${saisie('nom', 'Nom exact', f.nom, { requis: 1 })}
      ${saisie('organisme', 'Organisme de formation', f.organisme, { requis: 1, liste: 'organismes' })}
      ${choix('domaine', 'Domaine', DOMAINES, f.domaine, 'Choisir…')}
      ${zone('description', 'Description (facultatif)', f.description)}</fieldset>
    <fieldset><legend>Avancement</legend>
      ${choix('statut', 'Statut', STATUTS, f.statut)}
      <div class="deux">${saisie('debut', 'Début', f.debut, { type: 'date' })}${saisie('fin', 'Fin', f.fin, { type: 'date' })}</div>
      <div class="deux">${saisie('duree', 'Durée (heures)', virgule(f.duree), { mode: 'decimal', max: 8 })}${saisie('prix', 'Prix (€)', virgule(f.prix), { mode: 'decimal', max: 10, aide: '0 si gratuite' })}</div>
      ${saisie('langue', 'Langue', f.langue, { max: 80 })}</fieldset>
    <fieldset><legend>Preuve et compétences</legend>
      ${choix('typePreuve', 'Type de preuve obtenu', { aucune: 'Aucune preuve obtenue', ...TYPES }, f.typePreuve, undefined, "À remplir seulement si tu l'as déjà reçue. Ajoute ensuite le justificatif : lui seul est compté.")}
      ${saisie('emetteur', 'Organisme qui délivre le justificatif', f.emetteur, { liste: 'organismes' })}
      ${zone('competences', 'Compétences acquises (facultatif)', f.competences.join('\n'), AIDE_COMP)}
      ${f.demo && html`<label class="case"><input type="checkbox" name="demo" checked><span>Garder comme exemple<br><span class="aide">Décoche si tu suis vraiment cette formation.</span></span></label>`}</fieldset>
    <div class="barre-form"><button class="bouton fort">Enregistrer</button></div></form>`;
}
function formJustificatif(id, depuis) {
  const src = depuis && trouverF(depuis);
  const j = id ? trouverJ(id) : { type: '', titre: src?.nom || '', emetteur: src ? src.emetteur || src.organisme : '', date: '', domaine: src?.domaine || '', formationId: src ? src.id : null, lien: '', reference: '', description: '', competences: [], fichierId: null };
  if (!j) return introuvable("Ce justificatif n'existe pas ou a été supprimé.", '#/justificatifs');
  if (src && src.typePreuve !== 'aucune') j.type = src.typePreuve;
  const liables = Object.fromEntries(vraies().map(f => [f.id, f.nom]));
  return html`<a class="retour" href="${id ? '#/justificatif/' + id : src ? '#/formation/' + src.id : '#/justificatifs'}">${icone('retour')}Annuler</a>
  <h1 tabindex="-1">${id ? 'Modifier le justificatif' : 'Nouveau justificatif'}</h1>
  <form novalidate data-form="justificatif" data-id="${id || ''}">${organismes()}
    <fieldset><legend>Ce que tu as obtenu</legend>
      ${choix('type', 'Type', TYPES, j.type, 'Choisir…', 'Reprends le mot écrit sur le document. Un certificat ou un badge n’est pas un diplôme.')}
      ${saisie('titre', 'Titre', j.titre, { requis: 1 })}
      ${saisie('emetteur', 'Organisme émetteur', j.emetteur, { requis: 1, liste: 'organismes' })}
      ${saisie('date', "Date d'obtention", j.date, { type: 'date', requis: 1 })}
      ${choix('domaine', 'Catégorie', DOMAINES, j.domaine, 'Choisir…')}
      ${Object.keys(liables).length > 0 && choix('formationId', 'Formation liée (facultatif)', liables, j.formationId, 'Aucune')}</fieldset>
    <fieldset><legend>Preuve</legend>
      <div class="champ"><span class="etiquette">Image ou PDF</span><div id="choix-fichier"></div>
        <input type="file" class="cache" id="c-fichier" accept="application/pdf,image/png,image/jpeg,image/webp,image/gif" tabindex="-1" aria-label="Choisir un fichier">
        <p class="aide">${poids(TAILLE_MAX)} maximum. Le fichier reste sur ton appareil.</p><p class="erreur" id="e-fichier" role="alert" hidden></p></div>
      ${saisie('lien', 'Lien officiel de vérification', j.lien, { type: 'url', max: 2000, exemple: 'https://' })}
      ${saisie('reference', 'Numéro de référence (facultatif)', j.reference)}</fieldset>
    <fieldset><legend>Détails</legend>
      ${zone('description', 'Description (facultatif)', j.description)}
      ${zone('competences', 'Compétences acquises (facultatif)', j.competences.join('\n'), AIDE_COMP)}</fieldset>
    <div class="barre-form"><button class="bouton fort">Enregistrer</button></div></form>`;
}
async function montrerChoixFichier(id) {
  const z = $('#choix-fichier'); if (!z) return;
  const j = id && trouverJ(id);
  let f = fichierChoisi?.fichier;
  if (!f && j?.fichierId && !retirerFichier) f = await lire('fichiers', j.fichierId).catch(() => null);
  z.innerHTML = f ? html`<div class="fichier-choisi">${icone('trombone')}<span>${f.nom}<br><span class="petit doux">${poids(f.taille)}</span></span><button type="button" class="bouton" data-action="choisir-fichier">Changer</button><button type="button" class="bouton-icone" data-action="retirer-fichier" aria-label="Retirer le fichier">${icone('croix')}</button></div>`
    : html`<button type="button" class="bouton" data-action="choisir-fichier">${icone('trombone')}Choisir un fichier</button>`;
}
function montrerErreurs(form, erreurs) {
  form.querySelectorAll('.erreur').forEach(e => { e.hidden = true; });
  form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
  const noms = Object.keys(erreurs);
  for (const n of noms) { const e = $('#e-' + n, form), c = $('#c-' + n, form); e.textContent = erreurs[n]; e.hidden = false; c.setAttribute('aria-invalid', 'true'); }
  if (noms.length) {
    const premier = form.querySelector('[aria-invalid]'); premier.focus({ preventScroll: true });
    premier.closest('.champ').scrollIntoView({ block: 'center' });
  }
  return !noms.length;
}
function lireNombre(texte, max) {
  const t = texte.trim().replace(/[\s\u202f\u00a0]/g, '').replace(',', '.');
  if (!t) return null;
  return /^\d+(\.\d+)?$/.test(t) && +t <= max ? +t : NaN;
}
const listeCompetences = t => [...new Set(t.split('\n').map(x => x.trim().slice(0, 200)).filter(Boolean))].slice(0, 60);
const dateSaisie = (form, n, v, err) => { if (form.elements[n].validity.badInput || (v && !dateValide(v))) err[n] = 'Date incomplète ou incorrecte.'; };

async function enregistrerFormation(form) {
  const v = Object.fromEntries(new FormData(form)), id = form.dataset.id, ancien = id && trouverF(id), err = {};
  for (const k in v) v[k] = v[k].trim();
  const duree = lireNombre(v.duree, 99999), cout = lireNombre(v.prix, 9999999);
  if (!v.nom) err.nom = 'Écris le nom de la formation.';
  if (!v.organisme) err.organisme = "Écris l'organisme de formation.";
  if (!v.domaine) err.domaine = 'Choisis un domaine.';
  dateSaisie(form, 'debut', v.debut, err); dateSaisie(form, 'fin', v.fin, err);
  if (!err.fin && !err.debut && v.debut && v.fin && v.fin < v.debut) err.fin = 'La fin est avant le début.';
  else if (!err.fin && v.statut === 'terminee' && v.fin > aujourdhui()) err.fin = 'Une formation terminée ne peut pas finir dans le futur.';
  if (Number.isNaN(duree)) err.duree = 'Écris un nombre, par exemple 12 ou 1,5.';
  if (Number.isNaN(cout)) err.prix = 'Écris un nombre, par exemple 49 ou 0.';
  if (!montrerErreurs(form, err)) return;
  const f = {
    id: id || nouvelId(), nom: v.nom, organisme: v.organisme, emetteur: v.emetteur, description: v.description, domaine: v.domaine, debut: v.debut, fin: v.fin,
    duree, langue: v.langue, prix: cout, typePreuve: v.typePreuve, statut: v.statut, competences: listeCompetences(v.competences), demo: !!ancien?.demo && v.demo === 'on', cree: ancien ? ancien.cree : Date.now()
  };
  // Un exemple devenu une vraie formation perd son texte de démonstration.
  if (ancien?.demo && !f.demo && f.description.startsWith('Exemple de démonstration')) f.description = '';
  await ecrire(m => m('formations').put(f));
  await apresEnregistrement('#/formation/' + f.id, id ? 'Formation modifiée' : 'Formation ajoutée');
}
async function enregistrerJustificatif(form) {
  const v = Object.fromEntries(new FormData(form)), id = form.dataset.id, ancien = id && trouverJ(id), err = {};
  for (const k in v) v[k] = v[k].trim();
  if (!v.type) err.type = 'Choisis le type exact du justificatif.';
  if (!v.titre) err.titre = 'Écris le titre du justificatif.';
  if (!v.emetteur) err.emetteur = "Écris l'organisme émetteur.";
  if (!v.domaine) err.domaine = 'Choisis une catégorie.';
  dateSaisie(form, 'date', v.date, err);
  if (!err.date && !v.date) err.date = "Indique la date d'obtention.";
  else if (!err.date && v.date > aujourdhui()) err.date = "Cette date est dans le futur : n'ajoute que ce qui est déjà obtenu.";
  if (v.lien && !lienSur(v.lien)) err.lien = 'Le lien doit commencer par https://';
  if (!montrerErreurs(form, err)) return;
  const garde = ancien && !retirerFichier && !fichierChoisi;
  const j = {
    id: id || nouvelId(), type: v.type, titre: v.titre, emetteur: v.emetteur, date: v.date, domaine: v.domaine, formationId: v.formationId || null, lien: v.lien ? lienSur(v.lien) : '',
    reference: v.reference, description: v.description, competences: listeCompetences(v.competences), fichierId: garde ? ancien.fichierId : fichierChoisi?.fichier.id || null,
    vignette: garde ? ancien.vignette : fichierChoisi?.vignette || '', cree: ancien ? ancien.cree : Date.now()
  };
  await ecrire(m => {
    if (ancien?.fichierId && !garde) m('fichiers').delete(ancien.fichierId);
    if (fichierChoisi) m('fichiers').put(fichierChoisi.fichier);
    m('justificatifs').put(j);
    accorderPreuves(m, etat.justificatifs.filter(x => x.id !== j.id).concat(j), ancien, j);
  });
  await apresEnregistrement('#/justificatif/' + j.id, id ? 'Justificatif modifié' : 'Justificatif ajouté');
}
/* Garde « type de preuve obtenu » de la formation en accord avec les justificatifs liés. */
function accorderPreuves(m, justificatifs, avant, apres) {
  for (const idF of new Set([avant?.formationId, apres?.formationId].filter(Boolean))) {
    const f = trouverF(idF); if (!f) continue;
    const lies = justificatifs.filter(j => j.formationId === idF);
    if (!lies.some(j => j.type === f.typePreuve)) m('formations').put({ ...f, typePreuve: lies[0]?.type || 'aucune' });
  }
}
async function apresEnregistrement(vers, texte) {
  modifie = false;
  await recharger();
  navigator.storage?.persist?.().catch(() => {});
  location.replace(vers);
  annoncer(texte);
}

/* ---------- CV ---------- */
function contenuCV() {
  const garde = x => !etat.reglages.exclus.includes(x.id);
  return { formations: vraies().filter(f => f.statut === 'terminee' && garde(f)), justificatifs: etat.justificatifs.filter(garde) };
}
const preuveCV = f => { const p = preuvesDe(f.id); return p.length ? 'Justificatif : ' + p.map(j => TYPES[j.type].toLowerCase()).join(', ') : 'Formation suivie, sans justificatif enregistré'; };
/* Même contenu pour l'aperçu et pour le PDF. */
function sectionsCV() {
  const { formations, justificatifs } = contenuCV();
  const bloc = (titre, types) => ({
    titre, entrees: justificatifs.filter(j => types.includes(j.type)).map(j => {
      const f = j.formationId && trouverF(j.formationId);
      return { titre: j.titre, lignes: [[TYPES[j.type], j.emetteur].join(', '), 'Obtenu le ' + dateFr(j.date) + (f?.duree ? `, formation de ${nombre(f.duree)} h` : ''), j.competences.length && 'Compétences acquises : ' + j.competences.join(', '), j.reference && 'Référence : ' + j.reference].filter(Boolean), lien: j.lien };
    })
  });
  return [
    bloc('Diplômes', ['diplome']), bloc('Certifications professionnelles', ['pro']), bloc('Certificats, attestations et badges', ['certificat', 'attestation', 'badge']),
    { titre: 'Formations suivies', entrees: formations.map(f => ({ titre: f.nom, lignes: [f.organisme, [periode(f), f.duree !== null && nombre(f.duree) + ' h'].filter(Boolean).join(', '), f.competences.length && 'Compétences acquises : ' + f.competences.join(', '), preuveCV(f)].filter(Boolean) })) }
  ].filter(s => s.entrees.length);
}
function pageCV() {
  const f = vraies().filter(x => x.statut === 'terminee'), j = etat.justificatifs, r = etat.reglages;
  const coche = (x, titre, detail) => html`<label class="case"><input type="checkbox" data-cv="${x.id}" ${!r.exclus.includes(x.id) && brut('checked')}><span>${titre}<br><span class="aide">${detail}</span></span></label>`;
  if (!f.length && !j.length) return html`<h1 tabindex="-1">CV de formations</h1><div class="vide bloc"><p>Ton CV se remplit avec tes formations terminées et tes justificatifs obtenus. Les exemples de démonstration n'y figurent jamais.</p><a class="bouton fort" href="#/justificatif/nouveau">${icone('plus')}Ajouter un justificatif</a><a class="bouton" href="#/formation/nouvelle">${icone('plus')}Ajouter une formation</a></div>`;
  return html`<h1 tabindex="-1">CV de formations</h1>
  <form novalidate data-form="cv"><fieldset>${saisie('cvNom', 'Nom affiché en haut du CV', r.nom, { max: 120 })}${saisie('cvContact', 'Contact (facultatif)', r.contact, { exemple: 'E-mail, ville…' })}</fieldset></form>
  <details><summary>Choisir ce qui apparaît</summary>${j.map(x => coche(x, x.titre, TYPES[x.type]))}${f.map(x => coche(x, x.nom, 'Formation terminée'))}</details>
  <div class="actions"><button type="button" class="bouton fort" data-action="pdf">${icone('telecharger')}Télécharger le PDF</button></div>
  <section class="bloc"><h2>Aperçu</h2><div class="feuille" id="feuille">${feuilleCV()}</div></section>`;
}
function feuilleCV() {
  const s = sectionsCV(), r = etat.reglages;
  return html`<h2>${r.nom || 'CV de formations'}</h2>${r.nom && html`<p>CV de formations</p>`}${r.contact && html`<p>${r.contact}</p>`}
  ${s.length ? s.map(x => html`<h3>${x.titre}</h3>${x.entrees.map(e => html`<div class="poste"><strong>${e.titre}</strong>${e.lignes.map(l => html`<p>${l}</p>`)}${e.lien && html`<p><a href="${e.lien}" target="_blank" rel="noopener noreferrer">Vérifier en ligne</a></p>`}</div>`)}`) : html`<p class="bloc">Rien n'est coché : choisis au moins un élément.</p>`}`;
}

let jspdfPret = null;
function chargerJsPDF() {
  return jspdfPret ||= new Promise((ok, non) => {
    const s = document.createElement('script');
    s.src = 'jspdf.umd.min.js'; s.onload = () => ok(window.jspdf.jsPDF);
    s.onerror = () => { jspdfPret = null; s.remove(); non(refus("Le module PDF ne s'est pas chargé. Vérifie la connexion puis recommence.")); };
    document.head.append(s);
  });
}
async function genererPDF() {
  const sections = sectionsCV(), r = etat.reglages;
  if (!sections.length) throw refus('Rien à exporter : coche au moins un élément.');
  const jsPDF = await chargerJsPDF(), doc = new jsPDF({ unit: 'mm', format: 'a4', putOnlyUsedFonts: true });
  for (const [g, style] of [['400', 'normal'], ['700', 'bold']]) {
    const rep = await fetch(`police-pdf-${g}.ttf`);
    if (!rep.ok) throw refus("La police du PDF ne s'est pas chargée. Vérifie la connexion puis recommence.");
    doc.addFileToVFS(g + '.ttf', await enBase64(await rep.blob())); doc.addFont(g + '.ttf', 'Atkinson', style);
  }
  doc.setProperties({ title: 'CV de formations' + (r.nom ? ' – ' + r.nom : ''), creator: 'DexCert' });
  doc.setFont('Atkinson', 'normal');
  const connus = doc.getFont().metadata.cmap.unicode.codeMap, inconnus = new Set();
  const propre = t => [...String(t)].map(c => {
    if (connus[c.codePointAt(0)]) return c;
    const n = c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    if (n && [...n].every(x => connus[x.codePointAt(0)])) return n;
    if (/\s/.test(c)) return ' ';
    inconnus.add(c); return '?';
  }).join('');
  const G = 20, L = 170, BAS = 275; let y = 26;
  const place = h => { if (y + h > BAS) { doc.addPage(); y = 22; } };
  const ecrireTexte = (t, taille, style, couleur, avant = 0) => {
    doc.setFont('Atkinson', style); doc.setFontSize(taille); doc.setTextColor(...couleur);
    const h = taille * .3528 * 1.35; y += avant;
    for (const l of doc.splitTextToSize(propre(t), L)) { place(h); doc.text(l, G, y); y += h; }
  };
  const ENCRE = [18, 40, 46], PETROLE = [15, 86, 96], GRIS = [66, 88, 94];
  ecrireTexte(r.nom || 'CV de formations', 24, 'bold', ENCRE);
  if (r.nom) ecrireTexte('CV de formations', 13, 'normal', PETROLE);
  if (r.contact) ecrireTexte(r.contact, 10.5, 'normal', GRIS);
  const hauteur = e => { doc.setFont('Atkinson', 'normal'); doc.setFontSize(10.5); return 8 + e.lignes.reduce((s, l) => s + doc.splitTextToSize(propre(l), L).length * 5, 0) + (e.lien ? 5 : 0); };
  for (const s of sections) {
    y += 7; place(12 + Math.min(hauteur(s.entrees[0]), 60));
    ecrireTexte(s.titre, 14, 'bold', PETROLE);
    doc.setDrawColor(...PETROLE); doc.setLineWidth(.3); doc.line(G, y - 3.6, G + L, y - 3.6); y += 3.5;
    for (const e of s.entrees) {
      place(Math.min(hauteur(e), 200));
      ecrireTexte(e.titre, 11.5, 'bold', ENCRE);
      for (const l of e.lignes) ecrireTexte(l, 10.5, 'normal', GRIS);
      if (e.lien) { doc.setTextColor(...PETROLE); doc.setFont('Atkinson', 'normal'); place(5); doc.textWithLink('Vérifier en ligne', G, y, { url: e.lien }); const w = doc.getTextWidth('Vérifier en ligne'); doc.setLineWidth(.15); doc.line(G, y + .8, G + w, y + .8); y += 5; }
      y += 3.5;
    }
  }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) { doc.setPage(p); doc.setFont('Atkinson', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...GRIS); doc.text(`Établi avec DexCert le ${propre(dateFr(aujourdhui()))}`, G, 287); doc.text(`${p} / ${pages}`, G + L, 287, { align: 'right' }); }
  return { blob: doc.output('blob'), inconnus: [...inconnus] };
}

/* ---------- Réglages ---------- */
function pageReglages() {
  const demos = etat.formations.some(f => f.demo);
  if (navigator.storage?.estimate) navigator.storage.estimate().then(e => { const z = $('#place'); if (z && e.quota) z.textContent = `Environ ${poids(e.usage || 0)} utilisés sur l'appareil.`; }).catch(() => {});
  return html`<h1 tabindex="-1">Réglages</h1>
  <section class="reglage"><h2>Sauvegarde</h2><p>${etat.reglages.derniereSauvegarde ? 'Dernière sauvegarde : ' + dateFr(etat.reglages.derniereSauvegarde) + '.' : 'Aucune sauvegarde pour le moment.'} Le fichier contient tout, documents compris. Garde-le hors du téléphone.</p>
    <div class="actions"><button type="button" class="bouton fort" data-action="exporter">${icone('telecharger')}Exporter la sauvegarde</button><button type="button" class="bouton" data-action="importer">${icone('importer')}Importer une sauvegarde</button></div>
    <input type="file" class="cache" id="fichier-import" accept="application/json,.json" tabindex="-1" aria-label="Choisir une sauvegarde"></section>
  <section class="reglage"><h2>Affichage</h2><div class="actions"><button type="button" class="bouton" data-action="theme">${document.documentElement.dataset.theme === 'clair' ? html`${icone('lune')}Passer en mode sombre` : html`${icone('soleil')}Passer en mode clair`}</button></div></section>
  <section class="reglage"><h2>Exemples de démonstration</h2><p>Ils ne sont ni comptés ni mis dans le CV.</p><div class="actions"><button type="button" class="bouton" data-action="${demos ? 'retirer-demos' : 'remettre-demos'}">${demos ? 'Supprimer les exemples' : 'Remettre les exemples'}</button></div></section>
  <section class="reglage"><h2>Données</h2><p>Tout reste sur cet appareil : rien n'est envoyé à un serveur. Effacer les données du navigateur ou désinstaller l'application efface aussi le portefeuille, d'où l'intérêt de la sauvegarde.</p><p id="place"></p>
    <div class="actions"><button type="button" class="bouton danger" data-action="tout-effacer">${icone('poubelle')}Tout effacer</button></div></section>`;
}

/* ---------- Navigation ---------- */
const ONGLETS = [['', 'accueil', 'Accueil'], ['formations', 'formation', 'Formations'], ['justificatifs', 'diplome', 'Justificatifs'], ['cv', 'cv', 'CV'], ['reglages', 'reglages', 'Réglages']];
let hashActuel = '';
function afficher(focus = true) {
  const [p = '', a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/');
  hashActuel = location.hash; modifie = false; fichierChoisi = null; retirerFichier = false; libererFichier();
  let contenu, onglet = p;
  if (p === 'formations') contenu = pageListe('f');
  else if (p === 'justificatifs') contenu = pageListe('j');
  else if (p === 'cv') contenu = pageCV();
  else if (p === 'reglages') contenu = pageReglages();
  else if (p === 'formation') { onglet = 'formations'; contenu = a === 'nouvelle' ? formFormation() : b === 'modifier' ? formFormation(a) : pageFormation(a); }
  else if (p === 'justificatif') { onglet = 'justificatifs'; contenu = a === 'nouveau' ? formJustificatif(null, b) : b === 'modifier' ? formJustificatif(a) : pageJustificatif(a); }
  else { onglet = ''; contenu = pageAccueil(); }
  $('#contenu').innerHTML = html`<div class="page">${contenu}</div>`;
  $('#nav').innerHTML = html`${ONGLETS.map(([h, i, t]) => html`<a href="#/${h}" ${h === onglet && brut('aria-current="page"')}>${icone(i)}<span>${t}</span></a>`)}`;
  const titre = $('#contenu h1'); document.title = (titre && onglet !== '' ? titre.textContent + ' – ' : '') + 'DexCert';
  if ($('[data-form="justificatif"]')) montrerChoixFichier(b === 'modifier' ? a : '');
  if (focus) { scrollTo(0, 0); titre?.focus({ preventScroll: true }); }
}
window.addEventListener('hashchange', async () => {
  if (!modifie) return afficher();
  const cible = location.hash;
  if (cible === hashActuel) return;
  history.pushState(null, '', hashActuel);
  if (await confirmer('Quitter sans enregistrer ?', 'Ce que tu viens de saisir sera perdu.', 'Quitter')) { modifie = false; location.replace(cible); }
});
window.addEventListener('beforeunload', e => { if (modifie) e.preventDefault(); });

function dessinerBoutonTheme() {
  const clair = document.documentElement.dataset.theme === 'clair', b = $('#bouton-theme');
  b.innerHTML = icone(clair ? 'lune' : 'soleil'); b.setAttribute('aria-label', clair ? 'Passer en mode sombre' : 'Passer en mode clair');
}

/* ---------- Actions ---------- */
const actions = {
  saut() { $('#contenu').focus(); },
  theme() {
    const t = document.documentElement.dataset.theme === 'clair' ? 'sombre' : 'clair';
    appliquerTheme(t); memoire.ecrire('theme', t); dessinerBoutonTheme();
    if (location.hash === '#/reglages') afficher(false);
  },
  'vider-filtres'(b) { filtres[b.dataset.genre] = { q: '', domaine: '', choix: '' }; afficher(false); },
  'choisir-fichier'() { $('#c-fichier').click(); },
  'retirer-fichier'() { fichierChoisi = null; retirerFichier = true; modifie = true; montrerChoixFichier(''); },
  async agrandir() { await demander('Document', html`<img src="${urlOuverte}" alt="Document agrandi">`, [['', 'Fermer']], 'image'); },
  'telecharger-fichier'() { if (fichierOuvert) telecharger(fichierOuvert.blob, fichierOuvert.nom); },
  async 'supprimer-formation'(b) {
    const f = trouverF(b.dataset.id), p = preuvesDe(f.id);
    if (!await confirmer('Supprimer cette formation ?', `« ${f.nom} » sera supprimée définitivement.${p.length ? ` ${p.length > 1 ? `Ses ${p.length} justificatifs seront conservés, mais ne seront plus liés` : 'Son justificatif sera conservé, mais ne sera plus lié'} à une formation.` : ''}`, 'Supprimer')) return;
    await ecrire(m => { m('formations').delete(f.id); for (const j of p) m('justificatifs').put({ ...j, formationId: null }); });
    await recharger(); location.replace('#/formations'); annoncer('Formation supprimée');
  },
  async 'supprimer-justificatif'(b) {
    const j = trouverJ(b.dataset.id);
    if (!await confirmer('Supprimer ce justificatif ?', `« ${j.titre} »${j.fichierId ? ' et le document joint seront supprimés' : ' sera supprimé'} définitivement.`, 'Supprimer')) return;
    await ecrire(m => { m('justificatifs').delete(j.id); if (j.fichierId) m('fichiers').delete(j.fichierId); accorderPreuves(m, etat.justificatifs.filter(x => x.id !== j.id), j); });
    await recharger(); location.replace('#/justificatifs'); annoncer('Justificatif supprimé');
  },
  async exporter() { await exporter(); afficher(false); annoncer('Sauvegarde exportée'); },
  importer() { $('#fichier-import').click(); },
  async 'retirer-demos'() {
    if (!await confirmer('Supprimer les exemples ?', 'Les exemples de démonstration seront supprimés. Tes propres données ne changent pas.', 'Supprimer')) return;
    await ecrire(m => etat.formations.filter(f => f.demo).forEach(f => m('formations').delete(f.id)));
    await recharger(); afficher(false); annoncer('Exemples supprimés');
  },
  async 'remettre-demos'() {
    // Un exemple devenu une vraie formation n'est jamais écrasé.
    await ecrire(m => exemples().filter(f => !trouverF(f.id)).forEach(f => m('formations').put(f)));
    await recharger(); afficher(false); annoncer(etat.formations.some(f => f.demo) ? 'Exemples remis' : 'Les exemples sont déjà devenus de vraies formations');
  },
  async 'tout-effacer'() {
    const v = await demander('Tout effacer ?', html`<p>${pluriel(etat.formations.length, 'formation')}, ${pluriel(etat.justificatifs.length, 'justificatif')} et tous les documents joints seront supprimés définitivement de cet appareil.</p><p>Sans sauvegarde exportée, aucun retour possible.</p>`, [['', 'Annuler'], ['export', "Exporter d'abord"], ['oui', 'Tout effacer', 'danger']]);
    if (v === 'export') return actions.exporter();
    if (v !== 'oui') return;
    await ecrire(m => { for (const n of ['formations', 'justificatifs', 'fichiers']) m(n).clear(); m('reglages').put({ id: 'general', nom: '', contact: '', exclus: [], derniereSauvegarde: '' }); });
    await recharger(); afficher(false); annoncer('Portefeuille vidé');
  },
  async pdf() {
    await saisirCV();
    const { blob, inconnus } = await genererPDF();
    const nom = sansAccent(etat.reglages.nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    telecharger(blob, `cv-formations${nom ? '-' + nom : ''}.pdf`);
    annoncer(inconnus.length ? `PDF créé, mais ces caractères n'existent pas dans sa police : ${inconnus.slice(0, 8).join(' ')}` : 'PDF créé');
  }
};
async function saisirCV() {
  const f = $('[data-form="cv"]'); if (!f) return;
  etat.reglages.nom = f.elements.cvNom.value.trim(); etat.reglages.contact = f.elements.cvContact.value.trim();
  $('#feuille').innerHTML = feuilleCV();
  await enregistrerReglages();
}
let occupe = false;
async function executer(travail, bouton) {
  if (occupe) return;
  occupe = true; if (bouton) bouton.disabled = true;
  try { await travail(); } catch (e) { await demander("Ça n'a pas fonctionné", html`<p>${messageErreur(e)}</p>`, [['', 'Fermer']]); }
  finally { occupe = false; if (bouton) bouton.disabled = false; }
}

document.addEventListener('click', e => {
  const filtre = e.target.closest('[data-filtre]');
  if (filtre) { const g = filtre.getAttribute('href') === '#/formations' ? 'f' : 'j'; filtres[g] = { q: '', domaine: '', choix: filtre.dataset.filtre }; }
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.tagName === 'A') e.preventDefault();
  executer(() => actions[b.dataset.action](b), b.tagName === 'BUTTON' ? b : null);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector('button:not([type="button"])');
  if (f.dataset.form === 'formation') executer(() => enregistrerFormation(f), b);
  else if (f.dataset.form === 'justificatif') executer(() => enregistrerJustificatif(f), b);
});
document.addEventListener('input', e => {
  const c = e.target, z = c.closest('.filtres');
  if (z) { filtres[z.dataset.genre][c.name] = c.value; $('#resultats').innerHTML = resultats(z.dataset.genre); return; }
  const f = c.closest('form');
  if (f?.dataset.form === 'cv') { saisirCV().catch(messageErreur); return; }
  if (f && c.type !== 'file') modifie = true;
});
document.addEventListener('change', e => {
  const c = e.target;
  if (c.dataset.cv) {
    const x = new Set(etat.reglages.exclus); c.checked ? x.delete(c.dataset.cv) : x.add(c.dataset.cv);
    etat.reglages.exclus = [...x]; $('#feuille').innerHTML = feuilleCV(); enregistrerReglages().catch(messageErreur);
  }
  if (c.id === 'c-fichier' && c.files[0]) {
    const f = c.files[0], err = $('#e-fichier'), id = c.closest('form').dataset.id; c.value = ''; err.hidden = true;
    executer(async () => {
      try {
        const p = await preparerFichier(f); fichierChoisi = p; modifie = true; await montrerChoixFichier(id);
        if (p.reduit) annoncer(`Image trop lourde : réduite à ${poids(p.fichier.taille)}`);
      } catch (x) { err.textContent = x.message?.startsWith('!') ? x.message.slice(1) : "Ce fichier n'a pas pu être lu. Choisis-en un autre."; err.hidden = false; }
    });
  }
  if (c.id === 'fichier-import' && c.files[0]) {
    const f = c.files[0]; c.value = '';
    executer(async () => {
      const s = await lireSauvegarde(f);
      const v = await demander('Importer cette sauvegarde ?', html`<p>Elle contient ${pluriel(s.formations.length, 'formation')} et ${pluriel(s.justificatifs.length, 'justificatif')}.</p><p><strong>Fusionner</strong> garde tes données actuelles et ajoute celles du fichier. Une fiche présente des deux côtés prend la version du fichier.</p><p><strong>Tout remplacer</strong> supprime définitivement ce qui est sur cet appareil.</p>`, [['', 'Annuler'], ['fusion', 'Fusionner', 'fort'], ['remplacer', 'Tout remplacer', 'danger']]);
      if (!v) return;
      if (v === 'remplacer' && (etat.formations.length || etat.justificatifs.length) && !await confirmer('Remplacer toutes tes données ?', `${pluriel(etat.formations.length, 'formation')} et ${pluriel(etat.justificatifs.length, 'justificatif')} seront supprimés de cet appareil, puis remplacés par la sauvegarde.`, 'Tout remplacer')) return;
      await restaurer(s, v === 'remplacer'); afficher(false); annoncer('Sauvegarde importée');
    });
  }
});

/* ---------- Démarrage ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  $('#logo').innerHTML = anneau(41, 6, 12, 3, 'trace-logo') + '<path fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" d="M-15 1L-4 12L16-11"/>';
  dessinerBoutonTheme();
  try {
    bdd = await ouvrirBase();
    await recharger();
    if (!await lire('reglages', 'general')) {
      await ecrire(m => { m('reglages').put({ ...etat.reglages, id: 'general' }); exemples().forEach(f => m('formations').put(f)); });
      await recharger();
    }
    afficher(false);
  } catch (e) {
    console.error(e);
    $('#contenu').innerHTML = html`<h1>Le portefeuille ne s'ouvre pas</h1><p class="bloc">Le navigateur bloque l'enregistrement sur cet appareil. Quitte la navigation privée, ferme les autres onglets DexCert, puis recharge la page.</p>`;
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    try {
      const deja = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('service-worker.js');
      const proposer = sw => annoncer('Nouvelle version disponible.', 'Mettre à jour', () => sw.postMessage('mettre-a-jour'));
      if (reg.waiting && deja) proposer(reg.waiting);
      reg.addEventListener('updatefound', () => { const sw = reg.installing; sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) proposer(sw); }); });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (deja) location.reload(); });
    } catch (e) { console.error('Mode hors ligne indisponible', e); }
  }
});
