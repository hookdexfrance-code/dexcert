/* DexCert 3.0 : portefeuille personnel de certifications.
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
const TYPES_PLURIEL = { badge: 'Badges', certificat: 'Certificats', attestation: 'Attestations', diplome: 'Diplômes', pro: 'Certifications pro' };
const STATUTS = { afaire: 'À faire', encours: 'En cours', suivie: 'Suivie', terminee: 'Terminée', abandonnee: 'Abandonnée' };
const ICONE_STATUT = { afaire: 'calendrier', encours: 'encours', suivie: 'suivie', terminee: 'ok', abandonnee: 'croix' };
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
  suivie: '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
  oeil: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  objectif: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  historique: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  organisme: '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
  filtre: '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
  cadenas: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8h8"/><path d="M7 12h10"/><path d="M7 16h6"/>',
  graphique: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  calendrier: '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>',
  alerte: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  quiz: '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
  gauche: '<path d="m15 18-6-6 6-6"/>',
  droite: '<path d="m9 18 6-6-6-6"/>',
  restaurer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  installer: '<rect x="6" y="2" width="12" height="20" rx="2" ry="2"/><path d="M12 18h.01"/>',
  vide: '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
  remplacer: '<path d="M14 4a1 1 0 0 1 1-1"/><path d="M15 10a1 1 0 0 1-1-1"/><path d="M21 4a1 1 0 0 0-1-1"/><path d="M21 9a1 1 0 0 1-1 1"/><path d="m3 7 3 3 3-3"/><path d="M6 10V5a2 2 0 0 1 2-2h2"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  assistant: '<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',
  copier: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  coller: '<path d="M12 14h8"/><path d="M16 4h2a2 2 0 0 1 2 2v2.37"/><path d="m17 17 3-3-3-3"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-.37"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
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
  : f.debut ? `Depuis le ${dateFr(f.debut)}` : f.fin ? `${f.statut === 'terminee' ? 'Terminée le' : "Jusqu'au"} ${dateFr(f.fin)}` : '';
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
const etat = { formations: [], justificatifs: [], reglages: { nom: '', contact: '', exclus: [], derniereSauvegarde: '', modeleCV: 'sobre', objectifs: {} } };
/* Versions 2.0 et 3.0 : la base garde exactement la structure de la version 1.0 (nom, version, magasins).
   Les nouveaux champs sont facultatifs : une ancienne fiche est complétée en mémoire, jamais réécrite toute seule. */
const FORMATION_VIDE = { createur: '', emetteur: '', description: '', debut: '', fin: '', duree: null, langue: '', prix: null, url: '', quiz: false, typePreuve: 'aucune', competences: [], preuveVisee: '', descriptionCV: '', competencesProposees: [], aVerifier: [], origine: null };
const JUSTIFICATIF_VIDE = { formationId: null, lien: '', reference: '', description: '', competences: [], expiration: '', fichierId: null, vignette: '', competencesProposees: [], aVerifier: [], origine: null };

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
// Prévient les autres onglets DexCert ouverts pour qu'ils relisent les données.
const canal = 'BroadcastChannel' in window ? new BroadcastChannel('dexcert') : null;
/* Une seule transaction par opération : tout est enregistré, ou rien. */
function ecrire(travail) {
  return new Promise((ok, non) => {
    const t = bdd.transaction(['formations', 'justificatifs', 'fichiers', 'reglages'], 'readwrite');
    t.oncomplete = () => { canal?.postMessage('modifie'); ok(); };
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
  etat.formations = f.map(x => ({ ...FORMATION_VIDE, ...x })).sort((a, b) => cle(b).localeCompare(cle(a)) || b.cree - a.cree);
  etat.justificatifs = j.map(x => ({ ...JUSTIFICATIF_VIDE, ...x })).sort((a, b) => cle(b).localeCompare(cle(a)) || b.cree - a.cree);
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
    { ...base, id: 'demo-net-zero-101', nom: 'Net Zero 101', organisme: 'UNU-IAS', domaine: 'environnement', statut: 'suivie', description: 'Exemple de démonstration : formation étudiée, justificatif non obtenu.' },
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

const cleOrg = s => sansAccent(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || String(s).trim();
const anneeF = f => (f.fin || f.debut).slice(0, 4);
const enUTC = d => new Date(d + 'T00:00:00Z');
/* '' = sans date limite, sinon 'expire', 'bientot' (60 jours) ou 'valable'. */
function validite(j) {
  if (!j.expiration) return '';
  const jours = (enUTC(j.expiration) - enUTC(aujourdhui())) / 864e5;
  return jours < 0 ? 'expire' : jours <= 60 ? 'bientot' : 'valable';
}
const texteValidite = j => ({ '': '', expire: 'Expiré le ' + dateFr(j.expiration), bientot: 'Expire le ' + dateFr(j.expiration), valable: "Valable jusqu'au " + dateFr(j.expiration) })[validite(j)];
/* Ce qui est acquis, ligne par ligne. Badge, certificat et diplôme ne sont cochés que par un justificatif enregistré. */
function acquis(f) {
  const lies = preuvesDe(f.id), lignes = [
    ['Formation suivie', f.statut === 'suivie' || f.statut === 'terminee', f.statut === 'encours' ? 'En cours' : 'Non'],
    ['Formation terminée', f.statut === 'terminee', 'Non'],
    ['Quiz réussi', f.quiz, 'Non']
  ];
  for (const [t, nom] of [['badge', 'Badge obtenu'], ['certificat', 'Certificat obtenu'], ['diplome', 'Diplôme obtenu'], ['attestation', 'Attestation obtenue'], ['pro', 'Certification professionnelle obtenue']]) {
    const j = lies.find(x => x.type === t);
    if (j || f.typePreuve === t || ['badge', 'certificat', 'diplome'].includes(t)) lignes.push([nom, !!j, f.typePreuve === t ? 'Déclaré, justificatif à ajouter' : 'Non', j]);
  }
  return lignes;
}

/* ---------- Statistiques : toujours calculées sur les vraies fiches, sans les exemples ---------- */
function statistiques() {
  const fs = vraies(), js = etat.justificatifs, finies = fs.filter(f => f.statut === 'terminee');
  const orgs = new Map();
  for (const o of [...fs.filter(f => f.statut !== 'afaire').map(f => f.organisme), ...js.map(j => j.emetteur)]) if (o && !orgs.has(cleOrg(o))) orgs.set(cleOrg(o), o);
  return { fs, js, finies, encours: fs.filter(f => f.statut === 'encours'), heures: finies.reduce((s, f) => s + (f.duree || 0), 0), organismes: orgs.size, nb: t => js.filter(j => j.type === t).length };
}
const MESURES = { formations: 'Formations terminées', heures: 'Heures de formation', badges: 'Badges', certificats: 'Certificats' };
function bilan(annee) {
  const { finies, js } = statistiques(), f = finies.filter(x => x.fin.startsWith(annee)), j = js.filter(x => x.date.startsWith(annee));
  return { formations: f.length, heures: f.reduce((s, x) => s + (x.duree || 0), 0), badges: j.filter(x => x.type === 'badge').length, certificats: j.filter(x => x.type === 'certificat').length };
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
  setTimeout(() => d.remove(), bouton ? 60000 : 5000);
}
/* choix : [[valeur, libellé, classe]] ; renvoie la valeur choisie, ou null si on ferme.
   controle(valeur, dialogue) peut renvoyer un message d'erreur pour garder la fenêtre ouverte. */
function demander(titre, corps, choix, classe = '', controle = null) {
  const d = $('#dialogue');
  if (d.open) d.close();
  d.className = classe;
  d.innerHTML = html`<h2 id="dialogue-titre" tabindex="-1" class="${classe === 'image' ? 'cache' : ''}">${titre}</h2>${corps}<p class="erreur" id="dialogue-erreur" role="alert" hidden></p>
    <div class="actions">${choix.map(([v, l, c]) => html`<button type="button" class="bouton ${c || ''}" value="${v}">${l}</button>`)}</div>`;
  return new Promise(ok => {
    let valeur = null;
    d.onclick = e => {
      const b = e.target.closest('button[value]');
      if (!b) { if (e.target === d && !controle) d.close(); return; }
      if (!controle || !b.value) { valeur = b.value; d.close(); return; }
      b.disabled = true;
      Promise.resolve(controle(b.value, d)).catch(messageErreur).then(err => {
        b.disabled = false;
        const z = $('#dialogue-erreur');
        if (err) { z.textContent = err; z.hidden = false; } else { valeur = b.value; d.close(); }
      });
    };
    d.onclose = () => { d.onclose = null; ok(valeur); };
    d.showModal();
    (controle ? $('input', d) || $('#dialogue-titre') : $('button[value=""]', d))?.focus();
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
  let blob = new Blob([fichier], { type }), nom = fichier.name || 'justificatif.' + FORMATS[type], vignette = '', reduit = false, protege = false, final = type;
  if (type !== 'application/pdf') {
    if (blob.size > TAILLE_MAX) {
      const c = await redessiner(blob, 2600, 'image/jpeg');
      blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
      if (!blob || blob.size > TAILLE_MAX) throw refus('Cette image est trop lourde, même réduite. Choisis-en une plus légère.');
      final = 'image/jpeg'; nom = nom.replace(/\.\w+$/, '') + '.jpg'; reduit = true;
    }
    vignette = (await redessiner(blob, 160)).toDataURL('image/png');
  } else {
    let doc = null;
    try { doc = await ouvrirPdf(blob); } catch (e) {
      if (e?.name === 'InvalidPDFException') throw refus('Ce PDF est abîmé ou incomplet. Télécharge-le à nouveau puis recommence.');
      if (e?.name === 'PasswordException') protege = true; // gardé tel quel, mais sans aperçu
      else console.error(e); // lecteur PDF indisponible : le document reste utilisable
    }
    if (doc) try { vignette = (await dessinerPage(doc, 1, 160)).toDataURL('image/png'); } catch (e) { console.error(e); } finally { fermerPdf(doc); }
  }
  return { fichier: { id: nouvelId(), nom, type: final, taille: blob.size, blob }, vignette, reduit, protege };
}

/* Lecteur PDF (pdf.js), chargé seulement quand il sert. */
let pdfjsPret = null;
function chargerPdfjs() {
  return pdfjsPret ||= import('./pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', document.baseURI).href; return m; })
    .catch(e => { pdfjsPret = null; throw e; });
}
async function ouvrirPdf(blob) {
  const m = await chargerPdfjs();
  return m.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), wasmUrl: new URL('./', document.baseURI).href, verbosity: 0 }).promise;
}
const fermerPdf = doc => { doc?.loadingTask?.destroy().catch(() => {}); };
async function dessinerPage(doc, n, largeur) {
  const page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 });
  const v = page.getViewport({ scale: Math.min(largeur / v1.width, 4000 / v1.height) }), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(v.width)); c.height = Math.max(1, Math.round(v.height));
  await page.render({ canvas: c, viewport: v, background: '#ffffff' }).promise;
  return c;
}

/* ---------- Lecture facultative du texte d'un document (sur l'appareil) ---------- */
let tesseractPret = null;
function chargerTesseract() {
  return tesseractPret ||= new Promise((ok, non) => {
    const s = document.createElement('script');
    s.src = 'tesseract.min.js'; s.onload = () => ok(window.Tesseract);
    s.onerror = () => { tesseractPret = null; s.remove(); non(refus('Le module de lecture ne s\'est pas chargé. La première utilisation demande une connexion.')); };
    document.head.append(s);
  });
}
async function reconnaitre(canevas, progres) {
  const T = await chargerTesseract(), ici = f => new URL(f, document.baseURI).href;
  let moteur;
  try {
    const rate = new Promise((_, non) => setTimeout(() => non(new Error('délai')), 120000));
    moteur = await Promise.race([T.createWorker('fra', 1, {
      workerPath: ici('tesseract-worker.min.js'), workerBlobURL: false, corePath: ici('tesseract-core-simd-lstm.js'), langPath: ici('.').replace(/\/$/, ''), cacheMethod: 'none',
      logger: m => { if (m.status === 'recognizing text') progres(m.progress); }, errorHandler: e => console.error(e)
    }), rate]);
  } catch (e) { console.error(e); throw refus('Le module de lecture ne s\'est pas chargé. La première utilisation demande une connexion.'); }
  try {
    let t = '';
    for (const c of canevas) t += (await moteur.recognize(c)).data.text + '\n';
    return t;
  } finally { moteur.terminate(); }
}
async function lireTexte(f, progres) {
  if (f.type !== 'application/pdf') return reconnaitre([await redessiner(f.blob, 2200)], progres);
  let doc;
  try { doc = await ouvrirPdf(f.blob); } catch (e) { throw refus(e?.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe : son texte ne peut pas être lu.' : 'Ce PDF ne peut pas être lu.'); }
  try {
    let t = '';
    for (let n = 1; n <= Math.min(doc.numPages, 5); n++) for (const i of (await (await doc.getPage(n)).getTextContent()).items) t += (i.str || '') + (i.hasEOL ? '\n' : '');
    if (t.replace(/\s/g, '').length > 20) return t;
    const pages = [];
    for (let n = 1; n <= Math.min(doc.numPages, 3); n++) pages.push(await dessinerPage(doc, n, 1600));
    return await reconnaitre(pages, progres);
  } finally { fermerPdf(doc); }
}
const MOIS = 'janvier|january;fevrier|february;mars|march;avril|april;mai|may;juin|june;juillet|july;aout|august;septembre|september;octobre|october;novembre|november;decembre|december'.split(';').map(m => m.split('|'));
/* Repère des dates, liens et références dans le texte. Ce ne sont que des propositions : rien n'est rempli sans choix. */
function reperer(texte) {
  const lignes = [...new Set(texte.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l.length > 2 && l.length <= 200 && /\p{L}{2}/u.test(l)))].slice(0, 60);
  const dates = [], plat = sansAccent(texte), noms = MOIS.flat().join('|');
  const ajout = (a, m, j) => { const d = `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`; if (dateValide(d) && !dates.includes(d)) dates.push(d); };
  const mois = x => MOIS.findIndex(m => m.includes(x)) + 1;
  for (const m of plat.matchAll(new RegExp(`(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(${noms})\\s*,?\\s*(\\d{4})`, 'g'))) ajout(m[3], mois(m[2]), m[1]);
  for (const m of plat.matchAll(new RegExp(`(${noms})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*,?\\s*(\\d{4})`, 'g'))) ajout(m[3], mois(m[1]), m[2]);
  for (const m of plat.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) ajout(m[1], m[2], m[3]);
  for (const m of plat.matchAll(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/g)) ajout(m[3], m[2], m[1]);
  const liens = [...new Set([...texte.matchAll(/https?:\/\/[^\s<>"')]+/g)].map(m => lienSur(m[0].replace(/[.,;]+$/, ''))).filter(Boolean))].slice(0, 10);
  const refs = [...new Set([...texte.matchAll(/(?:credential|certificate|certificat|référence|reference|identifiant|numéro|n°|\bid\b|\bref\b)[^\n:#]{0,20}[:#\s]\s*([A-Z0-9][A-Z0-9/_-]{3,60})/gi)].map(m => m[1]).filter(x => /\d/.test(x) && !/^\d{4}$/.test(x)))].slice(0, 10);
  return { lignes, dates, liens, refs };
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
async function creerSauvegarde() {
  const { nom, contact, exclus, modeleCV, objectifs } = etat.reglages;
  const morceaux = [`{"application":"DexCert","format":3,"exporteLe":${JSON.stringify(new Date().toISOString())},"formations":${JSON.stringify(etat.formations)},"justificatifs":${JSON.stringify(etat.justificatifs)},"reglages":${JSON.stringify({ nom, contact, exclus, modeleCV, objectifs })},"fichiers":[`];
  let premier = true;
  for (const j of etat.justificatifs) {
    if (!j.fichierId) continue;
    const f = await lire('fichiers', j.fichierId);
    if (!f) throw refus(`Le fichier de « ${j.titre} » est introuvable sur l'appareil. Rouvre ce justificatif et ajoute-le à nouveau avant d'exporter.`);
    morceaux.push((premier ? '' : ',') + JSON.stringify({ id: f.id, nom: f.nom, type: f.type }).slice(0, -1) + ',"donnees":"', await enBase64(f.blob), '"}');
    premier = false;
  }
  morceaux.push(']}');
  const blob = new Blob(morceaux, { type: 'application/json' });
  // Relecture de contrôle : une sauvegarde qui ne pourrait pas être restaurée n'est jamais livrée.
  if (blob.size < 80 * Mo) {
    const lu = await controler(JSON.parse(await blob.text()));
    if (lu.formations.length !== etat.formations.length || lu.justificatifs.length !== etat.justificatifs.length) throw refus('La sauvegarde créée est incomplète. Recharge la page puis recommence.');
  }
  return blob;
}

/* Chiffrement facultatif : clé tirée du mot de passe par PBKDF2-SHA-256, contenu chiffré en AES-GCM 256 (Web Crypto). */
const ITERATIONS = 600000, MDP_MIN = 10;
async function cleDepuis(mdp, sel, iterations, usage) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations }, base, { name: 'AES-GCM', length: 256 }, false, [usage]);
}
async function chiffrer(blob, mdp) {
  const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cleDepuis(mdp, sel, ITERATIONS, 'encrypt'), await blob.arrayBuffer());
  const b = o => enBase64(new Blob([o]));
  return new Blob([`{"application":"DexCert","format":2,"chiffrement":${JSON.stringify({ methode: 'PBKDF2-SHA-256 + AES-GCM-256', iterations: ITERATIONS, sel: await b(sel), iv: await b(iv) })},"contenu":"`, await b(c), '"}'], { type: 'application/json' });
}
async function dechiffrer(d, mdp) {
  const o = async t => new Uint8Array(await depuisBase64(t, '').arrayBuffer());
  const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await o(d.chiffrement.iv) }, await cleDepuis(mdp, await o(d.chiffrement.sel), d.chiffrement.iterations, 'decrypt'), await o(d.contenu));
  return JSON.parse(new TextDecoder().decode(clair));
}
async function exporter() {
  let mdp = '';
  const v = await demander('Exporter la sauvegarde', html`<p>Le fichier contient tes fiches et tes documents. Avec un mot de passe, il est chiffré et illisible sans lui.</p>
    <div class="champ espace"><label for="mdp1">Mot de passe (facultatif)</label><input type="password" id="mdp1" autocomplete="new-password" maxlength="200"><p class="aide">${MDP_MIN} caractères au moins. S'il est oublié, personne ne pourra ouvrir la sauvegarde.</p></div>
    <div class="champ espace"><label for="mdp2">Le même mot de passe</label><input type="password" id="mdp2" autocomplete="new-password" maxlength="200"></div>`,
    [['', 'Annuler'], ['clair', 'Sans mot de passe'], ['chiffre', 'Chiffrer et exporter', 'fort']], '', (x, d) => {
      const a = $('#mdp1', d).value;
      if (x === 'clair') return a || $('#mdp2', d).value ? 'Tu as commencé un mot de passe : efface-le, ou choisis « Chiffrer et exporter ».' : '';
      if (!window.crypto?.subtle) return "Ce navigateur ne permet pas le chiffrement. Exporte sans mot de passe.";
      if (a.length < MDP_MIN) return `Écris au moins ${MDP_MIN} caractères.`;
      if (a !== $('#mdp2', d).value) return 'Les deux mots de passe sont différents.';
      mdp = a; return '';
    });
  $('#dialogue').innerHTML = '';
  if (!v) return false;
  annoncer('Préparation de la sauvegarde…');
  let blob = await creerSauvegarde();
  if (mdp) blob = await chiffrer(blob, mdp);
  telecharger(blob, `dexcert-sauvegarde-${mdp ? 'chiffree-' : ''}${aujourdhui()}.json`);
  etat.reglages.derniereSauvegarde = aujourdhui();
  await enregistrerReglages();
  return true;
}

async function lireSauvegarde(fichier) {
  if (fichier.size > TAILLE_MAX_IMPORT) throw refus(`Ce fichier pèse ${poids(fichier.size)}, la limite est de ${poids(TAILLE_MAX_IMPORT)}.`);
  let d;
  try { d = JSON.parse(await fichier.text()); } catch { throw refus("Ce fichier n'est pas une sauvegarde lisible : il est abîmé ou incomplet."); }
  if (d?.application === 'DexCert' && d.chiffrement) {
    const c = d.chiffrement;
    if (!window.crypto?.subtle || typeof d.contenu !== 'string' || typeof c.sel !== 'string' || typeof c.iv !== 'string' || !Number.isInteger(c.iterations) || c.iterations < 100000 || c.iterations > 5000000) throw refus('Cette sauvegarde chiffrée ne peut pas être ouverte ici.');
    let ouvert = null;
    const v = await demander('Sauvegarde chiffrée', html`<div class="champ espace"><label for="mdp1">Mot de passe de la sauvegarde</label><input type="password" id="mdp1" autocomplete="off" maxlength="200"></div>`, [['', 'Annuler'], ['ok', 'Ouvrir', 'fort']], '', async (_, z) => {
      try { ouvert = await dechiffrer(d, $('#mdp1', z).value); return ''; } catch { return 'Mot de passe incorrect, ou fichier modifié ou abîmé.'; }
    });
    $('#dialogue').innerHTML = '';
    if (!v) return null;
    d = ouvert;
  }
  return controler(d);
}
/* Contrôle complet du contenu avant de toucher à la base. Accepte les sauvegardes des versions 1.0, 2.0 et 3.0. */
async function controler(d) {
  if (d?.application !== 'DexCert' || !Array.isArray(d.formations) || !Array.isArray(d.justificatifs) || !Array.isArray(d.fichiers)) throw refus("Ce fichier n'est pas une sauvegarde DexCert.");
  if (![1, 2, 3].includes(d.format)) throw refus('Cette sauvegarde vient d\'une version plus récente de DexCert. Mets l\'application à jour puis recommence.');

  const pb = (ou, quoi) => { throw refus(`Sauvegarde refusée : ${ou}, ${quoi}. Rien n'a été modifié.`); };
  const id = (v, ou) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : pb(ou, 'identifiant incorrect');
  const texte = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const requis = (v, max, ou, champ) => texte(v, max).trim() || pb(ou, `${champ} manquant`);
  const date = (v, ou) => !v ? '' : typeof v === 'string' && dateValide(v) ? v : pb(ou, 'date incorrecte');
  const parmi = (v, liste, ou, champ) => typeof v === 'string' && Object.hasOwn(liste, v) ? v : pb(ou, `${champ} inconnu`);
  const nb = (v, ou) => v === null || v === undefined || v === '' ? null : typeof v === 'number' && isFinite(v) && v >= 0 ? v : pb(ou, 'nombre incorrect');
  const mots = v => Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 200)).slice(0, 60) : [];
  const origine = o => o && typeof o === 'object' && typeof o.le === 'string' && dateValide(o.le) ? { source: texte(o.source, 40), le: o.le } : null;
  const proposes = x => ({ competencesProposees: mots(x.competencesProposees), aVerifier: Array.isArray(x.aVerifier) ? x.aVerifier.filter(c => typeof c === 'string' && Object.hasOwn(NOMS_CHAMPS, c)) : [], origine: origine(x.origine) });
  const cree = v => typeof v === 'number' && isFinite(v) ? v : Date.now();
  const unique = (liste, nom) => { if (new Set(liste.map(x => x.id)).size !== liste.length) pb(nom, 'identifiants en double'); };

  const formations = d.formations.map((f, i) => {
    const ou = `formation n° ${i + 1}`; if (!f || typeof f !== 'object') pb(ou, 'contenu illisible');
    return {
      id: id(f.id, ou), nom: requis(f.nom, 200, ou, 'nom'), organisme: requis(f.organisme, 200, ou, 'organisme'), emetteur: texte(f.emetteur, 200),
      description: texte(f.description, 4000), domaine: parmi(f.domaine, DOMAINES, ou, 'domaine'), debut: date(f.debut, ou), fin: date(f.fin, ou),
      duree: nb(f.duree, ou), langue: texte(f.langue, 80), prix: nb(f.prix, ou), typePreuve: parmi(f.typePreuve, { aucune: 1, ...TYPES }, ou, 'type de preuve'),
      statut: parmi(f.statut, STATUTS, ou, 'statut'), createur: texte(f.createur, 200), url: lienSur(f.url), quiz: f.quiz === true, preuveVisee: f.preuveVisee ? parmi(f.preuveVisee, TYPES, ou, 'justificatif visé') : '', descriptionCV: texte(f.descriptionCV, 1000), ...proposes(f), competences: mots(f.competences), demo: f.demo === true, cree: cree(f.cree)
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
      lien: lienSur(j.lien), expiration: date(j.expiration, ou), ...proposes(j), reference: texte(j.reference, 200), description: texte(j.description, 4000), competences: mots(j.competences),
      fichierId: j.fichierId || null, vignette: typeof j.vignette === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(j.vignette) ? j.vignette : '', cree: cree(j.cree)
    };
  });
  unique(justificatifs, 'justificatifs');
  const r = d.reglages && typeof d.reglages === 'object' ? d.reglages : {};
  const objectifs = {};
  for (const [a, o] of Object.entries(r.objectifs && typeof r.objectifs === 'object' ? r.objectifs : {})) if (/^\d{4}$/.test(a) && o && typeof o === 'object') objectifs[a] = Object.fromEntries(Object.keys(MESURES).map(k => [k, typeof o[k] === 'number' && o[k] > 0 && isFinite(o[k]) ? o[k] : 0]));
  return { formations, justificatifs, fichiers, reglages: { objectifs, modeleCV: Object.hasOwn(MODELES, r.modeleCV) ? r.modeleCV : 'sobre', nom: texte(r.nom, 120), contact: texte(r.contact, 200), exclus: Array.isArray(r.exclus) ? r.exclus.filter(x => typeof x === 'string') : [] } };
}
async function restaurer(s, remplacer) {
  // Remplacement : les vraies fiches retirées passent d'abord par la corbeille.
  const retires = remplacer ? [...vraies().map(f => ['f', f]), ...etat.justificatifs.map(j => ['j', j])] : [];
  const jetes = await Promise.all(retires.map(([g, x]) => versCorbeille(g, x)));
  await ecrire(m => {
    if (remplacer) for (const n of ['formations', 'justificatifs', 'fichiers']) m(n).clear();
    else for (const j of s.justificatifs) { // fusion : retirer l'ancien fichier d'un justificatif écrasé
      const ancien = trouverJ(j.id);
      if (ancien?.fichierId && ancien.fichierId !== j.fichierId) m('fichiers').delete(ancien.fichierId);
    }
    for (const e of jetes) m('reglages').put(e);
    for (const n of ['formations', 'justificatifs', 'fichiers']) for (const x of s[n]) m(n).put(x);
    const a = etat.reglages;
    m('reglages').put({
      id: 'general', derniereSauvegarde: a.derniereSauvegarde,
      ...(remplacer ? s.reglages : { nom: a.nom || s.reglages.nom, contact: a.contact || s.reglages.contact, modeleCV: a.modeleCV, objectifs: { ...s.reglages.objectifs, ...a.objectifs }, exclus: [...new Set([...a.exclus, ...s.reglages.exclus])] })
    });
  });
  await recharger();
}

/* ---------- Corbeille : 30 jours pour revenir en arrière ----------
   Rangée dans le magasin « reglages » déjà existant, sous des clés « corbeille:… ». */
const JOURS_CORBEILLE = 30;
async function versCorbeille(genre, fiche) {
  const fichier = fiche.fichierId ? await lire('fichiers', fiche.fichierId) : null;
  return { id: 'corbeille:' + nouvelId(), genre, fiche, fichier: fichier || null, le: Date.now() };
}
const lireCorbeille = async () => (await lire('reglages')).filter(x => x.id.startsWith('corbeille:')).sort((a, b) => b.le - a.le);
async function purgerCorbeille() {
  const vieux = (await lireCorbeille()).filter(x => Date.now() - x.le > JOURS_CORBEILLE * 864e5);
  if (vieux.length) await ecrire(m => vieux.forEach(x => m('reglages').delete(x.id)));
}
async function sortirCorbeille(id) {
  const e = await lire('reglages', id);
  if (!e) throw refus("Cet élément n'est plus dans la corbeille.");
  const x = { ...e.fiche }, f = e.fichier && { ...e.fichier };
  if (e.genre === 'f' ? trouverF(x.id) : trouverJ(x.id)) x.id = nouvelId(); // une fiche actuelle n'est jamais écrasée
  if (f) { f.id = nouvelId(); x.fichierId = f.id; }
  if (e.genre === 'j' && x.formationId && !trouverF(x.formationId)) x.formationId = null;
  await ecrire(m => {
    if (f) m('fichiers').put(f);
    m(e.genre === 'f' ? 'formations' : 'justificatifs').put(x);
    if (e.genre === 'f') for (const j of e.liens || []) { const c = trouverJ(j); if (c && !c.formationId) m('justificatifs').put({ ...c, formationId: x.id }); }
    else accorderPreuves(m, [...etat.justificatifs, x], null, x);
    m('reglages').delete(id);
  });
  await recharger();
  return x;
}

/* ---------- Éléments d'interface ---------- */
const etiquetteStatut = s => html`<span class="etat s-${s}">${icone(ICONE_STATUT[s])}${STATUTS[s]}</span>`;
const marqueDemo = brut('<span class="demo">Exemple de démonstration</span>');
const carteFormation = f => html`<li><a class="carte" href="#/formation/${f.id}">
  <span class="vignette"><span class="rond">${icone(f.domaine)}</span></span>
  <div><h3>${f.nom}</h3><p>${f.organisme}</p>
  <div class="puces">${etiquetteStatut(f.statut)}<span class="doux">${etatPreuve(f)}</span></div>
  ${aVerifier(f) && html`<div class="puces">${marqueVerif}</div>`}${f.demo && html`<div class="puces">${marqueDemo}</div>`}</div></a></li>`;
const carteJustificatif = j => html`<li><a class="carte" href="#/justificatif/${j.id}">
  <span class="vignette">${j.vignette ? html`<img src="${j.vignette}" alt="">` : sceau(j)}</span>
  <div><h3>${j.titre}</h3><p>${j.emetteur}</p>
  <div class="puces"><span class="etat t-${j.type}">${icone(j.type)}${TYPES[j.type]}</span><span class="doux">${dateFr(j.date)}</span>${['expire', 'bientot'].includes(validite(j)) && html`<span class="etat alerte">${icone('alerte')}${texteValidite(j)}</span>`}${aVerifier(j) && marqueVerif}</div></div></a></li>`;
const segments = (liste, choisi, attr) => html`<div class="segments" role="group">${liste.map(([v, l]) => html`<button type="button" ${brut(attr)} value="${v}" aria-pressed="${v === choisi}">${l}</button>`)}</div>`;

/* ---------- Graphiques (dessinés ici, sans bibliothèque) ---------- */
const graph = { periode: 'annee', mesure: 'formations', colonne: '', domaine: '', type: '' };
function barres(genre, donnees) {
  const max = Math.max(...donnees.map(d => d.liste.length)), choisi = donnees.find(d => d.cle === graph[genre]);
  return html`<ul class="barres">${donnees.map(d => html`<li><button type="button" class="barre" data-action="graph-barre" data-genre="${genre}" data-cle="${d.cle}" aria-expanded="${d === choisi}">
    <span class="barre-nom">${icone(d.cle)}${d.nom}</span><strong>${d.liste.length}</strong>
    <svg height="12" width="100%" aria-hidden="true"><rect class="piste" width="100%" height="12" rx="4"/><rect class="marque-bar" width="${(d.liste.length / max * 100).toFixed(1)}%" height="12" rx="4"/></svg></button>
    ${d === choisi && html`<div class="detail"><ul>${d.liste.slice(0, 8).map(x => html`<li><a href="#/${x.nom ? 'formation' : 'justificatif'}/${x.id}">${x.nom || x.titre}</a></li>`)}</ul>${d.liste.length > 8 && html`<a class="bouton" href="#/${genre === 'domaine' ? 'formations' : 'justificatifs'}" data-genre="${genre === 'domaine' ? 'f' : 'j'}" data-cle="${genre}" data-filtre="${d.cle}">Voir les ${d.liste.length}</a>`}</div>`}</li>`)}</ul>`;
}
/* points : [{cle, court, long, valeur}] */
function colonnes(points, unite, choisi, objectif = 0) {
  const L = 340, H = 150, B = 22, max = Math.max(1, objectif, ...points.map(p => p.valeur)), pas = L / points.length, larg = Math.min(24, pas - 4);
  const y = v => 14 + (H - 14) * (1 - v / max), sel = points.find(p => p.cle === choisi) || [...points].reverse().find(p => p.valeur) || points.at(-1);
  return html`<p class="lecture" role="status"><strong>${nombre(sel.valeur)}</strong> ${sel.valeur >= 2 ? unite[1] : unite[0]}, ${sel.long}</p>
  <svg class="colonnes" viewBox="0 0 ${L} ${H + B}" role="group" aria-label="Graphique en colonnes">
    ${[max, max / 2].filter(v => Number.isInteger(v) || max > 10).map(v => html`<line class="grille" x1="0" x2="${L}" y1="${y(v)}" y2="${y(v)}"/><text class="axe" x="0" y="${y(v) - 3}">${nombre(Math.round(v * 10) / 10)}</text>`)}
    <line class="base" x1="0" x2="${L}" y1="${H}" y2="${H}"/>
    ${points.map((p, i) => { const x = i * pas + (pas - larg) / 2, h = H - y(p.valeur), ray = Math.min(4, h); return html`<g class="colonne ${p === sel ? 'choisie' : ''}" tabindex="0" role="button" aria-label="${p.long} : ${nombre(p.valeur)} ${p.valeur >= 2 ? unite[1] : unite[0]}" data-action="graph-colonne" data-cle="${p.cle}">
      <rect class="cible" x="${i * pas}" y="0" width="${pas}" height="${H + B}"/>${h > 0 && html`<path class="marque-bar" d="M${x} ${H}V${y(p.valeur) + ray}q0 ${-ray} ${ray} ${-ray}h${larg - 2 * ray}q${ray} 0 ${ray} ${ray}V${H}Z"/>`}<text class="axe" text-anchor="middle" x="${i * pas + pas / 2}" y="${H + 16}">${p.court}</text></g>`; })}
  </svg>
  <details class="chiffres"><summary>Voir les chiffres</summary><table><tbody>${points.map(p => html`<tr><th scope="row">${p.long}</th><td>${nombre(p.valeur)}</td></tr>`)}</tbody></table></details>`;
}
const UNITES = { formations: ['formation terminée', 'formations terminées'], heures: ['heure', 'heures'], badges: ['badge', 'badges'], certificats: ['certificat', 'certificats'] };
const moisFr = (a, m, long) => new Intl.DateTimeFormat('fr-FR', { month: long ? 'long' : 'narrow', ...(long && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(Date.UTC(a, m, 1)));
function pointsMois(liste, cleDate, poidsDe, debutA, debutM) {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(debutA, debutM + i, 1)), cle = d.toISOString().slice(0, 7);
    return { cle, court: moisFr(d.getUTCFullYear(), d.getUTCMonth()).toUpperCase(), long: moisFr(d.getUTCFullYear(), d.getUTCMonth(), true), valeur: liste.filter(x => x[cleDate].startsWith(cle)).reduce((s, x) => s + poidsDe(x), 0) };
  });
}
const poidsMesure = m => m === 'heures' ? x => x.duree || 0 : () => 1;
function graphiqueTemps() {
  const { finies } = statistiques(), datees = finies.filter(f => f.fin), sans = finies.length - datees.length, p = poidsMesure(graph.mesure);
  if (!datees.length) return html`<p class="doux">Aucune formation terminée avec une date de fin pour l'instant.</p>`;
  const an = +aujourdhui().slice(0, 4), mois = +aujourdhui().slice(5, 7);
  let points;
  if (graph.periode === 'mois') points = pointsMois(datees, 'fin', p, an - 1, mois);
  else {
    const premiere = Math.max(an - 11, Math.min(an - 3, ...datees.map(f => +f.fin.slice(0, 4))));
    points = Array.from({ length: an - premiere + 1 }, (_, i) => String(premiere + i)).map(a => ({ cle: a, court: an - premiere > 7 ? "'" + a.slice(2) : a, long: 'en ' + a, valeur: datees.filter(f => f.fin.startsWith(a)).reduce((s, f) => s + p(f), 0) }));
  }
  return html`<div class="filtre-graph">${segments([['annee', 'Par an'], ['mois', '12 derniers mois']], graph.periode, 'data-action="graph-periode"')}${segments([['formations', 'Formations'], ['heures', 'Heures']], graph.mesure, 'data-action="graph-mesure"')}</div>
  ${colonnes(points, UNITES[graph.mesure], graph.colonne)}${sans > 0 && html`<p class="petit doux">${pluriel(sans, 'formation terminée', 'formations terminées')} sans date de fin : non affichée${sans > 1 ? 's' : ''} ici.</p>`}`;
}
function graphiques() {
  const { fs, js } = statistiques();
  const tri = l => l.filter(d => d.liste.length).sort((a, b) => b.liste.length - a.liste.length);
  const dom = tri(Object.entries(DOMAINES).map(([cle, nom]) => ({ cle, nom, liste: fs.filter(f => f.domaine === cle) })));
  const typ = tri(Object.entries(TYPES).map(([cle, nom]) => ({ cle, nom, liste: js.filter(j => j.type === cle) })));
  if (!fs.length && !js.length) return html`<p class="doux">Les graphiques apparaîtront avec tes premières fiches.</p>`;
  return html`<div class="panneaux"><section class="panneau"><h3>Formations terminées au fil du temps</h3>${graphiqueTemps()}</section>
    ${dom.length > 0 && html`<section class="panneau"><h3>Formations par domaine</h3>${barres('domaine', dom)}</section>`}
    ${typ.length > 0 && html`<section class="panneau"><h3>Types de justificatifs</h3>${barres('type', typ)}</section>`}</div>`;
}
const options = (liste, choisi, vide) => html`${vide !== undefined && html`<option value="">${vide}</option>`}${Object.entries(liste).map(([v, l]) => html`<option value="${v}" ${v === choisi && brut('selected')}>${l}</option>`)}`;
const infos = lignes => html`<dl class="infos">${lignes.filter(l => l[1]).map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>`;

/* ---------- Pages ---------- */
function rappelSauvegarde() {
  if (!etat.justificatifs.length && !vraies().length) return '';
  const d = etat.reglages.derniereSauvegarde, jours = d ? Math.round((enUTC(aujourdhui()) - enUTC(d)) / 864e5) : null;
  if (jours !== null && jours < 30) return '';
  return html`<a class="bandeau" href="#/reglages">${icone('telecharger')}<span><strong>${d ? `Dernière sauvegarde il y a ${jours} jours` : 'Aucune sauvegarde pour le moment'}</strong><br>Exporte tes données depuis les réglages.</span></a>`;
}
function pageAccueil() {
  const s = statistiques(), { js } = s, prets = l => l.slice(0, 3), an = aujourdhui().slice(0, 4);
  const tous = etat.formations, prochaines = tous.filter(f => f.statut === 'afaire').sort((a, b) => (a.debut || '9999').localeCompare(b.debut || '9999')), encours = tous.filter(f => f.statut === 'encours');
  const recents = [...js].sort((a, b) => b.cree - a.cree).slice(0, 4), echeances = js.filter(j => ['expire', 'bientot'].includes(validite(j)));
  const aVoir = fichesAVerifier().length, obj = etat.reglages.objectifs[an], fait = bilan(an), suivis = obj ? Object.keys(MESURES).filter(k => obj[k]) : [];
  const tuile = (n, texte, ic, classe, g, cle, val) => {
    const dedans = html`<span class="${classe}">${icone(ic)}</span><strong>${n}</strong><span>${texte}</span>`;
    return g ? html`<a class="compteur" href="#/${g === 'f' ? 'formations' : 'justificatifs'}" data-genre="${g}" data-cle="${cle}" data-filtre="${val}">${dedans}</a>` : html`<div class="compteur">${dedans}</div>`;
  };
  const singulier = { badge: 'Badge', certificat: 'Certificat', attestation: 'Attestation', diplome: 'Diplôme', pro: 'Certification pro' };
  const section = (titre, liste, carte, vide) => html`<section class="bloc"><h2>${titre}</h2>${liste.length ? html`<ul class="liste">${liste.map(carte)}</ul>` : html`<p class="doux">${vide}</p>`}</section>`;
  const page = html`
  <h1 class="cache" tabindex="-1">Tableau de bord</h1>
  <div class="tableau">
    <section class="sceau-hero">${sceauPortefeuille([...js].reverse())}
      <p class="doux">${js.length ? (js.length > 1 ? 'justificatifs obtenus' : 'justificatif obtenu') : 'Ton sceau se dessine à chaque justificatif obtenu.'}</p></section>
    <section aria-label="Chiffres clés">
      <div class="compteurs">
        ${Object.keys(TYPES).map(t => tuile(s.nb(t), s.nb(t) > 1 ? TYPES_PLURIEL[t] : singulier[t], t, 't-' + t, 'j', 'type', t))}
        ${tuile(s.organismes, s.organismes > 1 ? 'Organismes' : 'Organisme', 'organisme', 'doux')}
        ${tuile(s.finies.length, s.finies.length > 1 ? 'Formations terminées' : 'Formation terminée', 'ok', 'doux', 'f', 'statut', 'terminee')}
        ${tuile(s.encours.length, s.encours.length > 1 ? 'Formations en cours' : 'Formation en cours', 'encours', 'doux', 'f', 'statut', 'encours')}
        ${tuile(nombre(s.heures), s.heures >= 2 ? 'Heures terminées' : 'Heure terminée', 'horloge', 'doux')}
      </div>
      ${tous.length > s.fs.length && html`<p class="aussi petit doux">Les exemples de démonstration ne sont pas comptés.</p>`}
      <div class="actions"><a class="bouton fort" href="#/justificatif/nouveau">${icone('plus')}Ajouter un justificatif</a><a class="bouton" href="#/formation/nouvelle">${icone('plus')}Ajouter une formation</a><a class="bouton" href="#/importer">${icone('importer')}Importer depuis ChatGPT</a></div>
    </section>
  </div>
  ${echeances.length > 0 && html`<section class="bloc"><h2>À renouveler</h2><ul class="liste">${echeances.map(carteJustificatif)}</ul></section>`}
  ${aVoir > 0 && html`<a class="bandeau" href="#/assistant">${icone('alerte')}<span><strong>${pluriel(aVoir, 'fiche à vérifier', 'fiches à vérifier')}</strong><br>Des informations proposées attendent ta confirmation.</span></a>`}
  ${rappelSauvegarde()}
  <div class="raccourcis">
    <a class="raccourci tout" href="#/assistant"><span class="doux">${icone('assistant')}</span><span><strong>Assistant DexCert</strong><br><span class="doux petit">Prépare, corrige et complète tes fiches avec ChatGPT</span></span></a>
    <a class="raccourci" href="#/badges"><span class="t-badge">${icone('badge')}</span><span><strong>Portefeuille de badges</strong><br><span class="doux petit">${s.nb('badge') ? pluriel(s.nb('badge'), 'badge') : 'Aucun badge pour le moment'}</span></span></a>
    <a class="raccourci" href="#/objectifs"><span class="doux">${icone('objectif')}</span><span class="large"><strong>Objectifs ${an}</strong>${suivis.length ? suivis.map(k => html`<span class="mini"><span>${MESURES[k]}</span><span>${nombre(fait[k])} / ${nombre(obj[k])}</span>${jauge(fait[k], obj[k], MESURES[k])}</span>`) : html`<br><span class="doux petit">Fixe un objectif et suis ta progression</span>`}</span></a>
  </div>
  ${section('Formations en cours', encours, carteFormation, 'Aucune formation en cours.')}
  ${section('Prochaines formations prévues', prets(prochaines), carteFormation, 'Rien de prévu. Ajoute une formation avec le statut « À faire ».')}
  ${section('Dernières formations terminées', prets([...s.finies].sort((a, b) => b.fin.localeCompare(a.fin))), carteFormation, 'Aucune formation terminée pour le moment.')}
  ${section('Dernières certifications ajoutées', recents, carteJustificatif, "Rien pour l'instant. Ajoute un badge, un certificat ou un diplôme que tu as déjà obtenu.")}
  <section class="bloc"><h2>Statistiques</h2><div id="graphiques">${graphiques()}</div></section>`;
  if (js.length) setTimeout(() => { dejaDessine = true; });
  return page;
}
const jauge = (fait, but, nom) => html`<svg class="jauge" height="10" width="100%" role="img" aria-label="${nom} : ${nombre(fait)} sur ${nombre(but)}"><rect class="piste" width="100%" height="10" rx="4"/>${fait > 0 && html`<rect class="${fait >= but ? 'marque-ok' : 'marque-bar'}" width="${Math.min(100, fait / but * 100).toFixed(1)}%" height="10" rx="4"/>`}</svg>`;

/* ---------- Badges ---------- */
const PLATEFORMES = [
  ['Credly', 'https://www.credly.com/', 'Badges de nombreux organismes, dont Google Cloud.'],
  ['Accredible', 'https://www.credential.net/', 'Badges et certificats hébergés sur credential.net.'],
  ['Google Skills', 'https://www.skills.google/', 'Profil et badges de la plateforme de Google.'],
  ['Validateur Open Badges', 'https://openbadgesvalidator.imsglobal.org/', 'Outil de 1EdTech, qui gère le standard Open Badges.']
];
const onglets = actif => html`<nav class="segments" aria-label="Justificatifs"><a href="#/justificatifs" ${actif === 'j' && brut('aria-current="page"')}>Tous</a><a href="#/badges" ${actif === 'b' && brut('aria-current="page"')}>Badges</a></nav>`;
function pageBadges() {
  const b = etat.justificatifs.filter(j => j.type === 'badge');
  return html`<div class="ligne-titre"><h1 tabindex="-1">Badges</h1><a class="bouton fort" href="#/justificatif/nouveau//badge">${icone('plus')}Ajouter</a></div>${onglets('b')}
  ${b.length ? html`<ul class="badges">${b.map(j => {
    const comp = j.competences.length ? j.competences : (j.formationId && trouverF(j.formationId)?.competences) || [];
    return html`<li class="badge"><a class="badge-lien" href="#/justificatif/${j.id}"><span class="badge-image">${j.fichierId && j.vignette ? html`<img src="${j.vignette}" alt="" data-image="${j.fichierId}">` : sceau(j)}</span><strong>${j.titre}</strong><span class="doux">${j.emetteur}</span><span class="doux petit">Obtenu le ${dateFr(j.date)}</span></a>
      ${j.expiration && html`<span class="petit ${validite(j) === 'valable' ? 'doux' : 'etat alerte'}">${texteValidite(j)}</span>`}
      ${comp.length > 0 && html`<ul class="etiquettes" aria-label="Compétences associées">${comp.slice(0, 6).map(c => html`<li>${c}</li>`)}</ul>`}
      ${j.lien ? html`<a class="bouton" href="${lienSur(j.lien)}" target="_blank" rel="noopener noreferrer">${icone('externe')}Vérifier en ligne</a>` : html`<span class="petit doux">Pas de lien de vérification</span>`}</li>`;
  })}</ul>` : html`<div class="vide bloc"><p>Aucun badge enregistré. Ajoute l'image du badge et le lien donné par l'organisme.</p></div>`}
  <section class="bloc"><h2>Vérifier un badge</h2><p class="doux">DexCert ne vérifie aucun badge lui-même. Seule la page officielle de l'organisme prouve qu'un badge est authentique.</p>
    <ul class="liste plateformes">${PLATEFORMES.map(([n, u, d]) => html`<li><a class="carte simple" href="${u}" target="_blank" rel="noopener noreferrer"><span class="rond">${icone('externe')}</span><div><h3>${n}</h3><p>${d}</p></div></a></li>`)}</ul></section>`;
}
/* Les cartes affichent d'abord la vignette, puis l'image d'origine, plus nette. */
let urlsBadges = [];
async function imagesBadges() {
  for (const i of document.querySelectorAll('[data-image]')) {
    const f = await lire('fichiers', i.dataset.image).catch(() => null);
    if (f && f.type !== 'application/pdf' && i.isConnected) { const u = URL.createObjectURL(f.blob); urlsBadges.push(u); i.src = u; }
  }
}

/* ---------- Objectifs et historique ---------- */
let mesureObjectif = 'formations';
function pageObjectifs(a) {
  const an = /^\d{4}$/.test(a) ? a : aujourdhui().slice(0, 4), o = etat.reglages.objectifs[an] || {}, fait = bilan(an), actifs = Object.keys(MESURES).filter(k => o[k]);
  return html`<h1 tabindex="-1">Objectifs</h1>
  <div class="annee"><a class="bouton-icone" href="#/objectifs/${+an - 1}" aria-label="Année ${+an - 1}">${icone('gauche')}</a><strong>${an}</strong><a class="bouton-icone" href="#/objectifs/${+an + 1}" aria-label="Année ${+an + 1}">${icone('droite')}</a></div>
  <section class="panneau">${actifs.length ? actifs.map(k => html`<div class="objectif"><span class="objectif-nom">${MESURES[k]}</span><span><strong>${nombre(fait[k])}</strong> sur ${nombre(o[k])}</span>${jauge(fait[k], o[k], MESURES[k])}<span class="petit doux">${fait[k] >= o[k] ? 'Objectif atteint' : `${Math.floor(fait[k] / o[k] * 100)} %, reste ${nombre(Math.round((o[k] - fait[k]) * 100) / 100)}`}</span></div>`) : html`<p class="doux">Aucun objectif pour ${an}.</p>`}</section>
  <details ${!actifs.length && brut('open')}><summary>${actifs.length ? 'Modifier les objectifs' : 'Fixer des objectifs'}</summary>
    <form novalidate data-form="objectifs" data-annee="${an}"><fieldset><div class="deux">${saisie('formations', 'Formations', o.formations || '', { mode: 'numeric', max: 4 })}${saisie('heures', 'Heures', o.heures || '', { mode: 'numeric', max: 5 })}</div><div class="deux">${saisie('badges', 'Badges', o.badges || '', { mode: 'numeric', max: 4 })}${saisie('certificats', 'Certificats', o.certificats || '', { mode: 'numeric', max: 4 })}</div><p class="aide">Laisse vide ce que tu ne veux pas suivre.</p><button class="bouton fort">Enregistrer</button></fieldset></form></details>
  <section class="bloc"><h2>Progression en ${an}</h2><div class="panneau" id="graph-objectif">${graphObjectif(an)}</div><p class="petit doux aussi">Sont comptées les formations terminées, à leur date de fin, et les badges et certificats, à leur date d'obtention.</p></section>
  <section class="bloc"><h2>Historique</h2>${historique()}</section>`;
}
function graphObjectif(an) {
  const { finies, js } = statistiques(), m = mesureObjectif, surF = m === 'formations' || m === 'heures';
  const liste = surF ? finies : js.filter(j => j.type === (m === 'badges' ? 'badge' : 'certificat')), cle = surF ? 'fin' : 'date';
  let total = 0;
  const points = pointsMois(liste, cle, poidsMesure(m), +an, 0).map(p => ({ ...p, valeur: total = Math.round((total + p.valeur) * 100) / 100, long: 'fin ' + p.long }));
  return html`${segments([['formations', 'Formations'], ['heures', 'Heures'], ['badges', 'Badges'], ['certificats', 'Certificats']], m, `data-action="graph-objectif" data-annee="${an}"`)}<p class="petit doux">Total cumulé depuis janvier</p>${colonnes(points, UNITES[m], graph.colonne || (an === aujourdhui().slice(0, 4) ? aujourdhui().slice(0, 7) : an + '-12'))}`;
}
function historique() {
  const e = [];
  for (const f of vraies()) {
    if (f.debut && f.debut <= aujourdhui() && f.statut !== 'afaire') e.push([f.debut, 'encours', 'Début de la formation', f.nom, '#/formation/' + f.id]);
    const fin = { terminee: ['ok', 'Formation terminée'], suivie: ['suivie', 'Formation suivie'], abandonnee: ['croix', 'Formation abandonnée'] }[f.statut];
    if (f.fin && fin) e.push([f.fin, ...fin, f.nom, '#/formation/' + f.id]);
  }
  for (const j of etat.justificatifs) e.push([j.date, j.type, TYPES[j.type], j.titre, '#/justificatif/' + j.id]);
  if (!e.length) return html`<p class="doux">Tes formations et justificatifs datés apparaîtront ici, du plus récent au plus ancien.</p>`;
  e.sort((a, b) => b[0].localeCompare(a[0]));
  return [...new Set(e.map(x => x[0].slice(0, 4)))].map(a => html`<h3 class="an-histo">${a}</h3><ol class="histo">${e.filter(x => x[0].startsWith(a)).map(([d, ic, quoi, nom, lien]) => html`<li><span class="histo-ic ${TYPES[ic] ? 't-' + ic : 'doux'}">${icone(ic)}</span><span><a href="${lien}">${nom}</a><br><span class="petit doux">${quoi}, ${dateFr(d)}</span></span></li>`)}</ol>`);
}

/* ---------- Listes, recherche, filtres et tris ---------- */
const TRIS = { recent: 'Plus récentes', ancien: 'Plus anciennes', long: 'Plus longues', court: 'Plus courtes', az: 'De A à Z', za: 'De Z à A' };
const VALIDITES = { sans: 'Sans date limite', valable: 'Valables', bientot: 'Expirent bientôt', expire: 'Expirés' };
const filtreVierge = () => ({ q: '', organisme: '', domaine: '', annee: '', statut: '', type: '', tri: 'recent' });
const filtres = { f: filtreVierge(), j: filtreVierge() };
let filtresOuverts = false;
const actifs = x => ['organisme', 'domaine', 'annee', 'statut', 'type'].filter(k => x[k]).length;
const listeDe = g => g === 'f' ? etat.formations : etat.justificatifs;
const anneeDe = e => e.nom ? anneeF(e) : e.date.slice(0, 4);
const orgsDe = e => e.nom ? [e.organisme, e.emetteur, e.createur] : [e.emetteur];
function pageListe(genre) {
  const estF = genre === 'f', x = filtres[genre], tout = listeDe(genre), orgs = new Map();
  for (const o of tout.flatMap(orgsDe)) if (o && !orgs.has(cleOrg(o))) orgs.set(cleOrg(o), o);
  const orgTries = Object.fromEntries([...orgs].sort((a, b) => a[1].localeCompare(b[1], 'fr'))), annees = [...new Set(tout.map(anneeDe).filter(Boolean))].sort().reverse();
  const sel = (n, l, liste, vide) => html`<div class="champ"><label for="x-${n}">${l}</label><select id="x-${n}" name="${n}">${options(liste, x[n], vide)}</select></div>`;
  return html`<div class="ligne-titre"><h1 tabindex="-1">${estF ? 'Formations' : 'Justificatifs'}</h1><a class="bouton fort" href="${estF ? '#/formation/nouvelle' : '#/justificatif/nouveau'}">${icone('plus')}Ajouter</a></div>${!estF && onglets('j')}
  ${tout.length ? html`<div class="filtres" data-genre="${genre}">
    <div class="cherche">${icone('recherche')}<input type="search" name="q" value="${x.q}" placeholder="Nom, organisme, compétence…" aria-label="Rechercher" enterkeyhint="search"></div>
    <button type="button" class="bouton" data-action="ouvrir-filtres" aria-expanded="${filtresOuverts}" aria-controls="plus-filtres">${icone('filtre')}<span id="nb-filtres">${actifs(x) ? `Filtres (${actifs(x)})` : 'Filtres'}</span></button>
    <select name="tri" aria-label="Trier">${options(TRIS, x.tri)}</select>
    <div id="plus-filtres" class="plus-filtres" ${!filtresOuverts && brut('hidden')}>
      ${sel('domaine', 'Domaine', DOMAINES, 'Tous')}${sel('organisme', 'Organisme', orgTries, 'Tous')}${sel('annee', 'Année', Object.fromEntries(annees.map(a => [' ' + a, a])), 'Toutes')}
      ${estF ? sel('statut', 'Statut', { ...STATUTS, quiz: 'Quiz réussi', averifier: 'À vérifier' }, 'Tous') : sel('statut', 'Validité', VALIDITES, 'Toutes')}
      ${sel('type', 'Type de justificatif', estF ? { ...TYPES, aucun: 'Aucun justificatif' } : TYPES, 'Tous')}</div></div>
  <div id="resultats">${resultats(genre)}</div>`
    : html`<div class="vide bloc"><p>${estF ? 'Aucune formation enregistrée. Note ici celles que tu veux faire, que tu suis ou que tu as terminées.' : 'Aucun justificatif enregistré. Ajoute ici seulement ce que tu as réellement obtenu : badge, certificat, attestation, diplôme ou certification professionnelle.'}</p></div>`}`;
}
function resultats(genre) {
  const x = filtres[genre], estF = genre === 'f', q = sansAccent(x.q).split(/\s+/).filter(Boolean);
  const duree = e => estF ? e.duree : (e.formationId && trouverF(e.formationId)?.duree) || null, nom = e => e.nom || e.titre, date = e => estF ? e.fin || e.debut : e.date;
  const liste = listeDe(genre).filter(e => {
    if (x.domaine && e.domaine !== x.domaine) return false;
    if (x.annee && anneeDe(e) !== x.annee.trim()) return false;
    if (x.organisme && !orgsDe(e).some(o => cleOrg(o) === x.organisme)) return false;
    if (x.statut && (estF ? (x.statut === 'quiz' ? !e.quiz : x.statut === 'averifier' ? !aVerifier(e) : e.statut !== x.statut) : (validite(e) || 'sans') !== x.statut)) return false;
    if (x.type) { const types = estF ? preuvesDe(e.id).map(j => j.type) : [e.type]; if (x.type === 'aucun' ? types.length : !types.includes(x.type)) return false; }
    const t = sansAccent([nom(e), ...orgsDe(e), e.description, e.langue, e.reference, DOMAINES[e.domaine], TYPES[e.type], STATUTS[e.statut], ...e.competences].filter(Boolean).join(' '));
    return q.every(m => t.includes(m));
  });
  // Les fiches sans date ou sans durée passent toujours à la fin du tri concerné.
  const vides = (a, b, f) => { const u = f(a), v = f(b), pu = u === null || u === '', pv = v === null || v === ''; return pu || pv ? pu - pv : 0; };
  const par = { recent: (a, b) => vides(a, b, date) || date(b).localeCompare(date(a)), ancien: (a, b) => vides(a, b, date) || date(a).localeCompare(date(b)), long: (a, b) => vides(a, b, duree) || duree(b) - duree(a), court: (a, b) => vides(a, b, duree) || duree(a) - duree(b), az: (a, b) => nom(a).localeCompare(nom(b), 'fr'), za: (a, b) => nom(b).localeCompare(nom(a), 'fr') };
  liste.sort((a, b) => par[x.tri](a, b) || b.cree - a.cree);
  return html`<div class="ligne-titre"><p class="doux petit" role="status">${pluriel(liste.length, estF ? 'formation' : 'justificatif')}</p>${(x.q || actifs(x) > 0) && html`<button type="button" class="bouton" data-action="vider-filtres" data-genre="${genre}">Effacer les filtres</button>`}</div>
  ${liste.length ? html`<ul class="liste bloc-liste">${liste.map(estF ? carteFormation : carteJustificatif)}</ul>` : html`<p class="vide">Aucun résultat avec ces filtres.</p>`}`;
}

const introuvable = (texte, lien) => html`<h1 tabindex="-1">Introuvable</h1><p class="bloc">${texte}</p><div class="actions"><a class="bouton" href="${lien}">Retour à la liste</a></div>`;

function pageFormation(id) {
  const f = trouverF(id);
  if (!f) return introuvable("Cette formation n'existe pas ou a été supprimée.", '#/formations');
  const p = preuvesDe(id);
  return html`<a class="retour" href="#/formations">${icone('retour')}Formations</a>
  <div class="fiche-tete">${f.demo && html`<div>${marqueDemo}</div>`}<h1 tabindex="-1">${f.nom}</h1><p class="doux">${f.organisme}</p><div>${etiquetteStatut(f.statut)}</div></div>
  ${blocVerification(f)}
  <section class="bloc"><h2>Ce qui est acquis</h2><ul class="acquis">${acquis(f).map(([n, oui, sinon, j]) => html`<li class="${oui ? 'oui' : 'non'}">${icone(oui ? 'ok' : 'vide')}<span>${n}</span><span>${j ? html`<a href="#/justificatif/${j.id}">Voir</a>` : oui ? 'Oui' : sinon}</span></li>`)}</ul></section>
  ${f.description && html`<p class="bloc pre">${f.description}</p>`}
  ${infos([['Créateur du contenu', f.createur], ['Organisme de formation', f.organisme], ['Justificatif délivré par', f.emetteur], ['Domaine', DOMAINES[f.domaine]], ['Dates', periode(f)], ['Durée réelle', f.duree !== null && nombre(f.duree) + ' h'], ['Langue', f.langue], ['Prix payé', prix(f.prix)], ['Compétences acquises', f.competences.join(', ')], ['Justificatif visé', f.preuveVisee && !p.length && TYPES[f.preuveVisee] + ', pas encore obtenu'], ['Description pour le CV', f.descriptionCV]])}
  ${f.demo ? html`<p class="note demo-note">Cet exemple n'est ni compté ni mis dans le CV. Pour l'utiliser vraiment, modifie-le et décoche « Garder comme exemple ».</p>`
    : f.statut === 'terminee' && !p.length && html`<p class="note">Formation terminée, sans justificatif enregistré. Elle apparaît comme formation suivie, jamais comme un diplôme ou un certificat.</p>`}
  ${p.length > 0 && html`<section class="bloc"><h2>${p.length > 1 ? 'Justificatifs liés' : 'Justificatif lié'}</h2><ul class="liste">${p.map(carteJustificatif)}</ul></section>`}
  <div class="actions">${f.url && html`<a class="bouton" href="${lienSur(f.url)}" target="_blank" rel="noopener noreferrer">${icone('externe')}Page officielle</a>`}${!f.demo && html`<a class="bouton ${p.length ? '' : 'fort'}" href="#/justificatif/nouveau/${id}">${icone('plus')}Ajouter le justificatif obtenu</a>`}
    <a class="bouton" href="#/formation/${id}/modifier">${icone('crayon')}Modifier</a>${!f.demo && html`<a class="bouton" href="#/assistant/corriger/${id}">${icone('assistant')}Compléter avec ChatGPT</a><button type="button" class="bouton" data-action="copier-json" data-id="${id}">${icone('copier')}Copier en JSON</button>`}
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
  ${blocVerification(j)}
  ${j.fichierId && html`<div id="zone-fichier"></div>`}
  ${j.description && html`<p class="bloc pre">${j.description}</p>`}
  ${infos([["Date d'obtention", dateFr(j.date)], ['Validité', texteValidite(j)], ['Organisme émetteur', j.emetteur], ['Domaine', DOMAINES[j.domaine]], ['Numéro de référence', j.reference], ['Compétences acquises', j.competences.join(', ')]])}
  ${f ? html`<section class="bloc"><h2>Formation liée</h2>${infos([['Nom exact', html`<a href="#/formation/${f.id}">${f.nom}</a>`], ['Statut', STATUTS[f.statut]], ['Créateur du contenu', f.createur], ['Organisme de formation', f.organisme], ['Dates', periode(f)], ['Durée réelle', f.duree !== null && nombre(f.duree) + ' h'], ['Langue', f.langue], ['Prix payé', prix(f.prix)], ['Page officielle', f.url && html`<a href="${lienSur(f.url)}" target="_blank" rel="noopener noreferrer">Ouvrir</a>`]])}</section>`
    : html`<p class="note">Aucune formation liée. <a href="#/formation/nouvelle/${j.id}">Créer la fiche de la formation</a> pour noter ses dates, sa durée, sa langue ou son prix.</p>`}
  ${!j.fichierId && !j.lien && html`<p class="note">Ni fichier ni lien de vérification : ajoute l'un des deux pour pouvoir prouver ce justificatif.</p>`}
  <div class="actions">${j.lien && html`<a class="bouton fort" href="${lienSur(j.lien)}" target="_blank" rel="noopener noreferrer">${icone('externe')}Vérifier en ligne</a>`}
    <a class="bouton" href="#/justificatif/${id}/modifier">${icone('crayon')}Modifier</a>
    <button type="button" class="bouton danger" data-action="supprimer-justificatif" data-id="${id}">${icone('poubelle')}Supprimer</button></div>
  <p class="petit doux aussi">Le motif du sceau est un dessin de DexCert. Seuls le document et le lien officiel ont valeur de preuve, et DexCert ne vérifie pas leur authenticité.</p>`;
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
  const pdf = f.type === 'application/pdf', infosFichier = html`<p class="petit doux nom-fichier">${f.nom}<br>${pdf ? 'PDF' : 'Image'}, ${poids(f.taille)}</p>`;
  z.innerHTML = html`${pdf ? html`<button type="button" class="apercu" data-action="agrandir" aria-label="Voir le PDF" id="apercu-pdf"><span class="apercu-attente">${icone('fichier')}Aperçu du PDF…</span></button>`
    : html`<button type="button" class="apercu" data-action="agrandir" aria-label="Agrandir l'image"><img src="${urlOuverte}" alt="Document : ${j.titre}"></button>`}${infosFichier}
    <div class="actions">${pdf && html`<a class="bouton" href="${urlOuverte}" target="_blank" rel="noopener">${icone('externe')}Ouvrir</a>`}<button type="button" class="bouton" data-action="telecharger-fichier">${icone('telecharger')}Télécharger</button><a class="bouton" href="#/justificatif/${j.id}/modifier">${icone('remplacer')}Remplacer</a></div>`;
  if (pdf) {
    let doc = null;
    try {
      doc = await ouvrirPdf(f.blob);
      const c = await dessinerPage(doc, 1, 900), b = $('#apercu-pdf');
      if (b && fichierOuvert === f) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Première page : ' + j.titre); b.replaceChildren(c); }
    } catch (e) {
      const b = $('#apercu-pdf'); if (b && fichierOuvert === f) { b.disabled = true; $('span', b).textContent = e?.name === 'PasswordException' ? 'PDF protégé par un mot de passe : pas d\'aperçu.' : 'Aperçu impossible. Utilise « Ouvrir » ou « Télécharger ».'; }
    } finally { fermerPdf(doc); }
  }
}
async function voirPdf(f) {
  const doc = await ouvrirPdf(f.blob); let n = 1;
  const page = async () => {
    const z = $('#pdf-page'); if (!z) return;
    $('#pdf-n').textContent = `Page ${n} sur ${doc.numPages}`; $('#pdf-av').disabled = n <= 1; $('#pdf-ap').disabled = n >= doc.numPages;
    const voulu = n, c = await dessinerPage(doc, n, Math.min(1800, innerWidth * Math.min(devicePixelRatio, 2.5)));
    if (voulu === n) z.replaceChildren(c);
  };
  const fini = demander('Document', html`<div id="pdf-page" class="pdf-page"></div><div class="pdf-barre"><button type="button" class="bouton-icone" id="pdf-av" aria-label="Page précédente">${icone('gauche')}</button><span id="pdf-n" role="status"></span><button type="button" class="bouton-icone" id="pdf-ap" aria-label="Page suivante">${icone('droite')}</button></div>`, [['', 'Fermer']], 'image');
  $('#pdf-av').onclick = () => { n--; page().catch(console.error); }; $('#pdf-ap').onclick = () => { n++; page().catch(console.error); };
  page().catch(console.error);
  await fini; fermerPdf(doc);
}

/* ---------- Formulaires ---------- */
let modifie = false, fichierChoisi = null, retirerFichier = false, fichierDuForm = null;
const champ = (nom, libelle, controle, aide) => html`<div class="champ"><label for="c-${nom}">${libelle}</label>${controle}${aide && html`<p class="aide" id="a-${nom}">${aide}</p>`}<p class="erreur" id="e-${nom}" hidden></p></div>`;
const saisie = (nom, libelle, valeur, o = {}) => champ(nom, libelle, html`<input id="c-${nom}" name="${nom}" type="${o.type || 'text'}" value="${valeur ?? ''}" maxlength="${o.max || 200}" ${o.requis && brut('required')} ${o.mode && html`inputmode="${o.mode}"`} ${o.liste && html`list="${o.liste}"`} ${o.exemple && html`placeholder="${o.exemple}"`} autocomplete="off" aria-describedby="${o.aide ? 'a-' + nom + ' ' : ''}e-${nom}">`, o.aide);
const zone = (nom, libelle, valeur, aide) => champ(nom, libelle, html`<textarea id="c-${nom}" name="${nom}" maxlength="4000" aria-describedby="${aide ? 'a-' + nom + ' ' : ''}e-${nom}">${valeur}</textarea>`, aide);
const choix = (nom, libelle, liste, valeur, vide, aide) => champ(nom, libelle, html`<select id="c-${nom}" name="${nom}" aria-describedby="${aide ? 'a-' + nom + ' ' : ''}e-${nom}">${options(liste, valeur, vide)}</select>`, aide);
const organismes = () => html`<datalist id="organismes">${[...new Set([...etat.formations.flatMap(f => [f.organisme, f.emetteur]), ...etat.justificatifs.map(j => j.emetteur)].filter(Boolean))].map(o => html`<option value="${o}">`)}</datalist>`;
const AIDE_COMP = 'Une par ligne. Écris seulement ce que tu sais vraiment faire : DexCert les recopie telles quelles dans le CV.';

function formFormation(id, depuisJ) {
  const j = depuisJ && trouverJ(depuisJ);
  const f = id ? trouverF(id) : { ...FORMATION_VIDE, nom: '', organisme: '', domaine: '', statut: 'afaire', ...(j && { nom: j.titre, organisme: j.emetteur, emetteur: j.emetteur, domaine: j.domaine, typePreuve: j.type, statut: 'terminee' }) };
  if (!f) return introuvable("Cette formation n'existe pas ou a été supprimée.", '#/formations');
  const virgule = n => n === null ? '' : String(n).replace('.', ',');
  return html`<a class="retour" href="${id ? '#/formation/' + id : '#/formations'}">${icone('retour')}Annuler</a>
  <h1 tabindex="-1">${id ? 'Modifier la formation' : 'Nouvelle formation'}</h1>
  <form novalidate data-form="formation" data-id="${id || ''}" data-lier="${j ? j.id : ''}">${organismes()}
    <fieldset><legend>La formation</legend>
      ${saisie('nom', 'Nom exact', f.nom, { requis: 1 })}
      ${saisie('organisme', 'Organisme de formation', f.organisme, { requis: 1, liste: 'organismes' })}
      ${saisie('createur', 'Créateur du contenu (facultatif)', f.createur, { liste: 'organismes', aide: "La personne ou l'organisme qui a conçu le cours." })}
      ${choix('domaine', 'Domaine', DOMAINES, f.domaine, 'Choisir…')}
      ${saisie('url', 'Page officielle de la formation', f.url, { type: 'url', max: 2000, exemple: 'https://' })}
      ${zone('description', 'Description personnelle (facultatif)', f.description)}</fieldset>
    <fieldset><legend>Avancement</legend>
      ${choix('statut', 'Statut', STATUTS, f.statut, undefined, '« Suivie » : tu as étudié le contenu sans le valider. « Terminée » : tu es allé au bout.')}
      <label class="case"><input type="checkbox" name="quiz" id="c-quiz" ${f.quiz && brut('checked')}><span>Quiz réussi<br><span class="aide">Réussir le quiz ne donne pas forcément un badge ou un certificat.</span></span></label><p class="erreur" id="e-quiz" hidden></p>
      <div class="deux">${saisie('debut', 'Début', f.debut, { type: 'date' })}${saisie('fin', 'Fin', f.fin, { type: 'date' })}</div>
      <div class="deux">${saisie('duree', 'Durée réelle (heures)', virgule(f.duree), { mode: 'decimal', max: 8 })}${saisie('prix', 'Prix payé (€)', virgule(f.prix), { mode: 'decimal', max: 10, aide: '0 si gratuite' })}</div>
      ${saisie('langue', 'Langue', f.langue, { max: 80 })}</fieldset>
    <fieldset><legend>Preuve et compétences</legend>
      ${choix('typePreuve', 'Type de preuve obtenu', { aucune: 'Aucune preuve obtenue', ...TYPES }, f.typePreuve, undefined, "À remplir seulement si tu l'as déjà reçue. Ajoute ensuite le justificatif : lui seul est compté.")}
      ${saisie('emetteur', 'Organisme qui délivre le justificatif', f.emetteur, { liste: 'organismes' })}
      ${choix('preuveVisee', 'Justificatif visé (facultatif)', TYPES, f.preuveVisee, 'Aucun', 'Celui que la formation permet de recevoir, même si tu ne l’as pas encore.')}
      ${zone('competences', 'Compétences acquises (facultatif)', f.competences.join('\n'), AIDE_COMP)}
      ${zone('descriptionCV', 'Description pour le CV (facultatif)', f.descriptionCV)}
      ${f.demo && html`<label class="case"><input type="checkbox" name="demo" checked><span>Garder comme exemple<br><span class="aide">Décoche si tu suis vraiment cette formation.</span></span></label>`}</fieldset>
    <div class="barre-form"><button class="bouton fort">Enregistrer</button></div></form>`;
}
function formJustificatif(id, depuis) {
  const src = depuis && trouverF(depuis), typeVoulu = !id && Object.hasOwn(TYPES, location.hash.split('/')[4] || '') ? location.hash.split('/')[4] : '';
  const j = id ? trouverJ(id) : { ...JUSTIFICATIF_VIDE, type: typeVoulu, titre: src?.nom || '', emetteur: src ? src.emetteur || src.organisme : '', date: '', domaine: src?.domaine || '', formationId: src ? src.id : null, lien: '', reference: '', description: '', competences: [], fichierId: null };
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
      <div class="deux">${saisie('date', "Date d'obtention", j.date, { type: 'date', requis: 1 })}${saisie('expiration', 'Expiration', j.expiration, { type: 'date', aide: 'Si elle existe' })}</div>
      ${choix('domaine', 'Domaine', DOMAINES, j.domaine, 'Choisir…')}
      ${Object.keys(liables).length > 0 && choix('formationId', 'Formation liée (facultatif)', liables, j.formationId, 'Aucune')}</fieldset>
    <fieldset><legend>Preuve</legend>
      <div class="champ"><span class="etiquette">Image ou PDF</span><div id="choix-fichier"></div>
        <input type="file" class="cache" id="c-fichier" accept="application/pdf,image/png,image/jpeg,image/webp,image/gif" tabindex="-1" aria-label="Choisir un fichier">
        <p class="aide">PDF, PNG, JPG, WebP ou GIF, ${poids(TAILLE_MAX)} maximum. Le fichier reste sur ton appareil.</p><p class="erreur" id="e-fichier" role="alert" hidden></p></div>
      ${saisie('lien', 'Lien officiel de vérification', j.lien, { type: 'url', max: 2000, exemple: 'https://' })}
      ${saisie('reference', 'Numéro de référence (facultatif)', j.reference)}</fieldset>
    <fieldset><legend>Détails</legend>
      ${zone('description', 'Description personnelle (facultatif)', j.description)}
      ${zone('competences', 'Compétences acquises (facultatif)', j.competences.join('\n'), AIDE_COMP)}</fieldset>
    <div class="barre-form"><button class="bouton fort">Enregistrer</button></div></form>`;
}
async function montrerChoixFichier(id) {
  const z = $('#choix-fichier'); if (!z) return;
  const j = id && trouverJ(id);
  let f = fichierChoisi?.fichier;
  if (!f && j?.fichierId && !retirerFichier) f = await lire('fichiers', j.fichierId).catch(() => null);
  fichierDuForm = f || null;
  const vignette = fichierChoisi ? fichierChoisi.vignette : f && j?.vignette;
  z.innerHTML = f ? html`<div class="fichier-choisi">${vignette ? html`<img src="${vignette}" alt="Aperçu du document">` : icone('trombone')}<span>${f.nom}<br><span class="petit doux">${poids(f.taille)}</span></span><button type="button" class="bouton" data-action="choisir-fichier">Remplacer</button><button type="button" class="bouton-icone" data-action="retirer-fichier" aria-label="Retirer le fichier">${icone('croix')}</button></div>
    <button type="button" class="bouton lire" data-action="lire-texte">${icone('scan')}<span id="lire-etat">Lire le texte du document</span></button><p class="aide">Facultatif. La lecture se fait sur ton appareil et tu choisis ce qui est recopié. La première fois, une photo ou un scan demande de charger environ 4 Mo.</p>`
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
  if (v.url && !lienSur(v.url)) err.url = 'Le lien doit commencer par https://';
  if (v.statut === 'afaire' && v.quiz) err.quiz = 'Une formation à faire ne peut pas avoir de quiz réussi.';
  if (v.statut === 'afaire' && v.typePreuve !== 'aucune') err.typePreuve = 'Une formation à faire ne peut pas avoir de preuve obtenue.';
  if (Number.isNaN(duree)) err.duree = 'Écris un nombre, par exemple 12 ou 1,5.';
  if (Number.isNaN(cout)) err.prix = 'Écris un nombre, par exemple 49 ou 0.';
  if (!montrerErreurs(form, err)) return;
  const lie = !id && form.dataset.lier && trouverJ(form.dataset.lier);
  const f = {
    ...ancien, id: id || nouvelId(), createur: v.createur, url: v.url ? lienSur(v.url) : '', quiz: v.quiz === 'on', preuveVisee: v.preuveVisee, descriptionCV: v.descriptionCV.slice(0, 1000), nom: v.nom, organisme: v.organisme, emetteur: v.emetteur, description: v.description, domaine: v.domaine, debut: v.debut, fin: v.fin,
    duree, langue: v.langue, prix: cout, typePreuve: v.typePreuve, statut: v.statut, competences: listeCompetences(v.competences), demo: !!ancien?.demo && v.demo === 'on', cree: ancien ? ancien.cree : Date.now()
  };
  f.aVerifier = resteAVerifier(ancien, f);
  // Un exemple devenu une vraie formation perd son texte de démonstration.
  if (ancien?.demo && !f.demo && f.description.startsWith('Exemple de démonstration')) f.description = '';
  await ecrire(m => { m('formations').put(f); if (lie) m('justificatifs').put({ ...lie, formationId: f.id }); });
  await apresEnregistrement('#/formation/' + f.id, id ? 'Formation modifiée' : 'Formation ajoutée');
}
async function enregistrerJustificatif(form) {
  const v = Object.fromEntries(new FormData(form)), id = form.dataset.id, ancien = id && trouverJ(id), err = {};
  for (const k in v) v[k] = v[k].trim();
  if (!v.type) err.type = 'Choisis le type exact du justificatif.';
  if (!v.titre) err.titre = 'Écris le titre du justificatif.';
  if (!v.emetteur) err.emetteur = "Écris l'organisme émetteur.";
  if (!v.domaine) err.domaine = 'Choisis un domaine.';
  dateSaisie(form, 'date', v.date, err);
  if (!err.date && !v.date) err.date = "Indique la date d'obtention.";
  else if (!err.date && v.date > aujourdhui()) err.date = "Cette date est dans le futur : n'ajoute que ce qui est déjà obtenu.";
  dateSaisie(form, 'expiration', v.expiration, err);
  if (!err.expiration && !err.date && v.expiration && v.expiration < v.date) err.expiration = "L'expiration est avant l'obtention.";
  if (v.lien && !lienSur(v.lien)) err.lien = 'Le lien doit commencer par https://';
  if (!montrerErreurs(form, err)) return;
  const garde = ancien && !retirerFichier && !fichierChoisi;
  const j = {
    ...ancien, id: id || nouvelId(), expiration: v.expiration, type: v.type, titre: v.titre, emetteur: v.emetteur, date: v.date, domaine: v.domaine, formationId: v.formationId || null, lien: v.lien ? lienSur(v.lien) : '',
    reference: v.reference, description: v.description, competences: listeCompetences(v.competences), fichierId: garde ? ancien.fichierId : fichierChoisi?.fichier.id || null,
    vignette: garde ? ancien.vignette : fichierChoisi?.vignette || '', cree: ancien ? ancien.cree : Date.now()
  };
  j.aVerifier = resteAVerifier(ancien, j);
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
const MODELES = {
  sobre: { nom: 'Sobre et professionnel', couleur: [18, 40, 46], entete: 'simple' },
  ingenierie: { nom: 'Ingénierie', suite: 'en ingénierie et sciences', couleur: [28, 66, 118], entete: 'cartouche', colonne: true, domaines: ['ingenierie', 'sciences', 'projet', 'energie', 'hydrogene'] },
  info: { nom: 'Informatique et IA', suite: 'en informatique et IA', couleur: [78, 56, 168], entete: 'bande', colonne: true, domaines: ['ia', 'informatique', 'programmation'] },
  energie: { nom: 'Énergie et environnement', suite: 'en énergie et environnement', couleur: [12, 104, 78], entete: 'lisere', domaines: ['energie', 'hydrogene', 'environnement'] }
};
/* Un justificatif lié à une formation non terminée n'entre pas dans les certifications obtenues. */
const horsCV = j => { const f = j.formationId && trouverF(j.formationId); return !!f && f.statut !== 'terminee'; };
/* Une information proposée et pas encore vérifiée n'entre jamais dans le CV. */
const nonVerifie = x => (x.aVerifier || []).some(c => !x.nom || ['nom', 'organisme', 'statut', 'debut', 'fin', 'duree'].includes(c));
function contenuCV() {
  const garde = x => !etat.reglages.exclus.includes(x.id);
  return { formations: vraies().filter(f => f.statut === 'terminee' && garde(f) && !nonVerifie(f)), justificatifs: etat.justificatifs.filter(j => garde(j) && !horsCV(j) && !nonVerifie(j)) };
}
const preuveCV = f => { const p = preuvesDe(f.id); return p.length ? 'Justificatif : ' + p.map(j => TYPES[j.type].toLowerCase()).join(', ') : 'Formation terminée, sans justificatif enregistré'; };
/* Même contenu pour l'aperçu et pour le PDF. */
function sectionsCV() {
  const { formations, justificatifs } = contenuCV(), m = MODELES[etat.reglages.modeleCV] || MODELES.sobre;
  const eJ = j => {
    const f = j.formationId && trouverF(j.formationId), comp = j.competences;
    return { titre: j.titre, quand: 'Obtenu le ' + dateFr(j.date), lignes: [[TYPES[j.type], j.emetteur].join(', '), f?.duree && !f.aVerifier.includes('duree') && `Formation de ${nombre(f.duree)} h`, texteValidite(j), comp.length && 'Compétences acquises : ' + comp.join(', '), j.reference && 'Référence : ' + j.reference].filter(Boolean), lien: j.lien };
  };
  const eF = f => ({ titre: f.nom, quand: periode(f), lignes: [[f.organisme, f.duree !== null && nombre(f.duree) + ' h'].filter(Boolean).join(', '), !f.aVerifier.includes('descriptionCV') && f.descriptionCV.replace(/\s*\n\s*/g, ' '), f.competences.length && 'Compétences acquises : ' + f.competences.join(', '), preuveCV(f)].filter(Boolean) });
  const bloc = (titre, liste, e) => liste.length ? { titre, entrees: liste.map(e) } : null;
  if (!m.domaines) return [
    bloc('Diplômes', justificatifs.filter(j => j.type === 'diplome'), eJ), bloc('Certifications professionnelles', justificatifs.filter(j => j.type === 'pro'), eJ),
    bloc('Certificats, attestations et badges', justificatifs.filter(j => ['certificat', 'attestation', 'badge'].includes(j.type)), eJ), bloc('Formations terminées', formations, eF)
  ].filter(Boolean);
  const dans = x => m.domaines.includes(x.domaine), hors = x => !dans(x);
  const comp = [...new Set([...justificatifs, ...formations].filter(dans).flatMap(x => x.competences))];
  return [
    comp.length && { titre: 'Compétences acquises ' + m.suite, texte: comp.join(', ') },
    bloc('Certifications obtenues ' + m.suite, justificatifs.filter(dans), eJ), bloc('Formations terminées ' + m.suite, formations.filter(dans), eF),
    bloc('Autres certifications obtenues', justificatifs.filter(hors), eJ), bloc('Autres formations terminées', formations.filter(hors), eF)
  ].filter(Boolean);
}
function pageCV() {
  const attente = [...vraies().filter(x => x.statut === 'terminee'), ...etat.justificatifs].filter(nonVerifie), f = vraies().filter(x => x.statut === 'terminee' && !nonVerifie(x)), j = etat.justificatifs.filter(x => !horsCV(x) && !nonVerifie(x)), masques = etat.justificatifs.filter(horsCV), r = etat.reglages;
  const coche = (x, titre, detail) => html`<label class="case"><input type="checkbox" data-cv="${x.id}" ${!r.exclus.includes(x.id) && brut('checked')}><span>${titre}<br><span class="aide">${detail}</span></span></label>`;
  const note = html`${attente.length > 0 && html`<p class="note">${pluriel(attente.length, 'fiche absente', 'fiches absentes')} du CV tant que tu n'as pas vérifié les informations proposées : ${attente.map((x, i) => html`${i ? ', ' : ''}<a href="#/${x.nom ? 'formation' : 'justificatif'}/${x.id}">${x.nom || x.titre}</a>`)}.</p>`}${masques.length > 0 && html`<p class="note">${pluriel(masques.length, 'justificatif absent', 'justificatifs absents')} du CV, car la formation liée n'est pas marquée « Terminée » : ${masques.map((x, i) => html`${i ? ', ' : ''}<a href="#/formation/${x.formationId}">${x.titre}</a>`)}.</p>`}`;
  if (!f.length && !j.length) return html`<h1 tabindex="-1">CV de formations</h1><div class="vide bloc"><p>Ton CV se remplit avec tes formations terminées et tes justificatifs obtenus. Les exemples de démonstration n'y figurent jamais.</p><a class="bouton fort" href="#/justificatif/nouveau">${icone('plus')}Ajouter un justificatif</a><a class="bouton" href="#/formation/nouvelle">${icone('plus')}Ajouter une formation</a></div>${note}`;
  return html`<h1 tabindex="-1">CV de formations</h1>
  <form novalidate data-form="cv"><fieldset class="modeles"><legend>Présentation</legend>${Object.entries(MODELES).map(([k, m]) => html`<label class="modele"><input type="radio" name="modeleCV" value="${k}" ${k === r.modeleCV && brut('checked')}><span class="mini-cv m-${k}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>${m.nom}</span></label>`)}</fieldset>
  <fieldset>${saisie('cvNom', 'Nom affiché en haut du CV', r.nom, { max: 120 })}${saisie('cvContact', 'Contact (facultatif)', r.contact, { exemple: 'E-mail, ville…' })}</fieldset></form>
  <details><summary>Choisir ce qui apparaît</summary><div class="actions"><button type="button" class="bouton" data-action="cv-tout" value="1">Tout cocher</button><button type="button" class="bouton" data-action="cv-tout" value="">Tout décocher</button></div>${j.map(x => coche(x, x.titre, `${TYPES[x.type]}, ${DOMAINES[x.domaine]}`))}${f.map(x => coche(x, x.nom, `Formation terminée, ${DOMAINES[x.domaine]}`))}</details>${note}
  <div class="actions"><button type="button" class="bouton fort" data-action="pdf">${icone('telecharger')}Télécharger le PDF</button></div>
  <section class="bloc"><h2>Aperçu</h2>${blocFeuille()}</section>`;
}
const blocFeuille = () => html`<div class="feuille f-${etat.reglages.modeleCV}" id="feuille">${feuilleCV()}</div>`;
function feuilleCV() {
  const s = sectionsCV(), r = etat.reglages;
  return html`<header><h2>${r.nom || 'CV de formations'}</h2>${r.nom && html`<p>CV de formations</p>`}${r.contact && html`<p>${r.contact}</p>`}</header>
  ${s.length ? s.map(x => html`<h3>${x.titre}</h3>${x.texte ? html`<p>${x.texte}</p>` : x.entrees.map(e => html`<div class="poste"><p class="quand">${e.quand}</p><div><strong>${e.titre}</strong>${e.lignes.map(l => html`<p>${l}</p>`)}${e.lien && html`<p><a href="${e.lien}" target="_blank" rel="noopener noreferrer">Vérifier en ligne</a></p>`}</div></div>`)}`) : html`<p class="bloc">Rien n'est coché : choisis au moins un élément.</p>`}`;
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
  const sections = sectionsCV(), r = etat.reglages, modele = MODELES[r.modeleCV] || MODELES.sobre;
  if (!sections.some(s => s.entrees)) throw refus('Rien à exporter : coche au moins un élément.');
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
  const BAS = 275, COUL = modele.couleur, ENCRE = [18, 40, 46], GRIS = [66, 88, 94], BLANC = [255, 255, 255];
  const G = modele.entete === 'lisere' ? 26 : 20, L = 190 - G, col = modele.colonne ? 38 : 0;
  let y = 26;
  const decor = () => { if (modele.entete === 'lisere') { doc.setFillColor(...COUL); doc.rect(0, 0, 9, 297, 'F'); } };
  const place = h => { if (y + h > BAS) { doc.addPage(); decor(); y = 22; } };
  const police = (taille, style, couleur) => { doc.setFont('Atkinson', style); doc.setFontSize(taille); doc.setTextColor(...couleur); };
  const ecrireTexte = (t, taille, style, couleur, x = G, larg = L) => {
    police(taille, style, couleur);
    const h = taille * .3528 * 1.35;
    for (const l of doc.splitTextToSize(propre(t), larg)) { place(h); police(taille, style, couleur); doc.text(l, x, y); y += h; }
  };
  const sousTitre = r.nom ? 'CV de formations' : '', titre = r.nom || 'CV de formations';
  decor();
  if (modele.entete === 'bande') {
    police(24, 'bold', BLANC); const n = doc.splitTextToSize(propre(titre), 170).length, contact = r.contact ? doc.setFontSize(10.5).splitTextToSize(propre(r.contact), 170).length : 0;
    const haut = 18 + n * 11.4 + (sousTitre ? 6.5 : 0) + contact * 5;
    doc.setFillColor(...COUL); doc.rect(0, 0, 210, haut, 'F'); y = 19;
    ecrireTexte(titre, 24, 'bold', BLANC); if (sousTitre) ecrireTexte(sousTitre, 13, 'normal', BLANC); if (r.contact) ecrireTexte(r.contact, 10.5, 'normal', BLANC);
    y = haut + 5;
  } else if (modele.entete === 'cartouche') { // comme le cartouche d'un dessin technique
    y = 27; ecrireTexte(titre, 20, 'bold', ENCRE, G + 5, L - 10); const milieu = y - 3; y += 3.5;
    ecrireTexte([sousTitre, r.contact].filter(Boolean).join(' | ') || dateFr(aujourdhui()), 10.5, 'normal', GRIS, G + 5, L - 10);
    doc.setDrawColor(...COUL); doc.setLineWidth(.5); doc.rect(G, 16, L, y - 17); doc.setLineWidth(.2); doc.line(G, milieu, G + L, milieu); y += 3;
  } else {
    ecrireTexte(titre, 24, 'bold', ENCRE); if (sousTitre) ecrireTexte(sousTitre, 13, 'normal', COUL); if (r.contact) ecrireTexte(r.contact, 10.5, 'normal', GRIS);
  }
  const X = G + col, W = L - col;
  const lignesDe = e => col || !e.quand ? e.lignes : [e.lignes[0], e.quand, ...e.lignes.slice(1)];
  const hauteur = e => { police(10.5, 'normal', GRIS); return 8 + lignesDe(e).reduce((s, l) => s + doc.splitTextToSize(propre(l), W).length * 5, 0) + (e.lien ? 5 : 0); };
  for (const s of sections) {
    y += 6; place(16 + (s.entrees ? Math.min(hauteur(s.entrees[0]), 60) : 10));
    ecrireTexte(s.titre, 14, 'bold', COUL);
    doc.setDrawColor(...COUL); doc.setLineWidth(.3); doc.line(G, y - 3.6, G + L, y - 3.6); y += 3.5;
    if (s.texte) { ecrireTexte(s.texte, 10.5, 'normal', ENCRE); continue; }
    for (const e of s.entrees) {
      place(Math.min(hauteur(e), 200));
      if (col && e.quand) { const haut = y, page = doc.getNumberOfPages(); police(9.5, 'normal', GRIS); doc.splitTextToSize(propre(e.quand), col - 5).forEach((l, i) => doc.text(l, G, haut + i * 4.6)); doc.setPage(page); }
      ecrireTexte(e.titre, 11.5, 'bold', ENCRE, X, W);
      for (const l of lignesDe(e)) ecrireTexte(l, 10.5, 'normal', GRIS, X, W);
      if (e.lien) { place(5); police(10.5, 'normal', COUL); doc.textWithLink('Vérifier en ligne', X, y, { url: e.lien }); const w = doc.getTextWidth('Vérifier en ligne'); doc.setDrawColor(...COUL); doc.setLineWidth(.15); doc.line(X, y + .8, X + w, y + .8); y += 5; }
      y += 3.5;
    }
  }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) { doc.setPage(p); police(8.5, 'normal', GRIS); doc.text(`Établi avec DexCert le ${propre(dateFr(aujourdhui()))}`, G, 287); doc.text(`${p} / ${pages}`, G + L, 287, { align: 'right' }); }
  return { blob: doc.output('blob'), inconnus: [...inconnus] };
}

/* ---------- Réglages ---------- */
function pageReglages() {
  const demos = etat.formations.some(f => f.demo);
  if (navigator.storage?.estimate) navigator.storage.estimate().then(e => { const z = $('#place'); if (z && e.quota) z.textContent = `Environ ${poids(e.usage || 0)} utilisés sur l'appareil.`; }).catch(() => {});
  return html`<h1 tabindex="-1">Réglages</h1>
  <section class="reglage"><h2>Sauvegarde</h2><p>${etat.reglages.derniereSauvegarde ? 'Dernière sauvegarde : ' + dateFr(etat.reglages.derniereSauvegarde) + '.' : 'Aucune sauvegarde pour le moment.'} Le fichier contient tout, documents compris. Garde-le hors du téléphone. Tu peux le protéger par un mot de passe.</p>
    <div class="actions"><button type="button" class="bouton fort" data-action="exporter">${icone('telecharger')}Exporter la sauvegarde</button><button type="button" class="bouton" data-action="importer">${icone('importer')}Importer une sauvegarde</button></div>
    <input type="file" class="cache" id="fichier-import" accept="application/json,.json" tabindex="-1" aria-label="Choisir une sauvegarde"></section>
  <section class="reglage" id="zone-corbeille"><h2>Corbeille</h2><p>Chargement…</p></section>
  ${installation && html`<section class="reglage"><h2>Application</h2><p>Installe DexCert pour l'ouvrir comme une application, même hors connexion.</p><div class="actions"><button type="button" class="bouton" data-action="installer">${icone('installer')}Installer DexCert</button></div></section>`}
  <section class="reglage"><h2>Affichage</h2><div class="actions"><button type="button" class="bouton" data-action="theme">${document.documentElement.dataset.theme === 'clair' ? html`${icone('lune')}Passer en mode sombre` : html`${icone('soleil')}Passer en mode clair`}</button></div></section>
  <section class="reglage"><h2>Exemples de démonstration</h2><p>Ils ne sont ni comptés ni mis dans le CV.</p><div class="actions"><button type="button" class="bouton" data-action="${demos ? 'retirer-demos' : 'remettre-demos'}">${demos ? 'Supprimer les exemples' : 'Remettre les exemples'}</button></div></section>
  <section class="reglage"><h2>Confidentialité et données</h2><p>Tout reste sur cet appareil : rien n'est envoyé à un serveur. Sur l'appareil, les données ne sont pas chiffrées par DexCert : une personne qui peut ouvrir ce navigateur peut les voir. Seule la sauvegarde avec mot de passe est chiffrée.</p><p>Effacer les données du navigateur ou désinstaller l'application efface aussi le portefeuille, d'où l'intérêt de la sauvegarde.</p><p id="place"></p>
    <div class="actions"><button type="button" class="bouton danger" data-action="tout-effacer">${icone('poubelle')}Tout effacer</button></div><p class="petit">DexCert 3.0</p></section>`;
}
async function montrerCorbeille() {
  const c = await lireCorbeille().catch(() => []), z = $('#zone-corbeille'); if (!z) return;
  z.innerHTML = html`<h2>Corbeille</h2>${c.length ? html`<p>Les fiches supprimées restent ici ${JOURS_CORBEILLE} jours, avec leur document. Elles ne sont pas dans la sauvegarde.</p><ul class="corbeille">${c.map(x => html`<li><span><strong>${x.fiche.nom || x.fiche.titre}</strong><br><span class="petit doux">${x.genre === 'f' ? 'Formation' : TYPES[x.fiche.type]}, supprimé${x.genre === 'f' ? 'e' : ''} le ${dateFr(new Date(x.le).toISOString().slice(0, 10))}</span></span><button type="button" class="bouton" data-action="restaurer-corbeille" data-id="${x.id}">${icone('restaurer')}Restaurer</button></li>`)}</ul><div class="actions"><button type="button" class="bouton danger" data-action="vider-corbeille">Vider la corbeille</button></div>` : html`<p>Vide. Une fiche supprimée y reste ${JOURS_CORBEILLE} jours.</p>`}`;
}

/* ---------- Navigation ---------- */
const ONGLETS = [['', 'accueil', 'Accueil'], ['formations', 'formation', 'Formations'], ['justificatifs', 'diplome', 'Justificatifs'], ['badges', 'badge', 'Badges', 1], ['objectifs', 'objectif', 'Objectifs', 1], ['assistant', 'assistant', 'Assistant', 1], ['cv', 'cv', 'CV'], ['reglages', 'reglages', 'Réglages']];
let hashActuel = '';
function afficher(focus = true) {
  const [p = '', a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/');
  hashActuel = location.hash; modifie = false; fichierChoisi = null; retirerFichier = false; libererFichier();
  let contenu, onglet = p;
  graph.colonne = ''; urlsBadges.forEach(u => URL.revokeObjectURL(u)); urlsBadges = [];
  if (p === 'formations') contenu = pageListe('f');
  else if (p === 'badges') contenu = pageBadges();
  else if (p === 'objectifs') contenu = pageObjectifs(a);
  else if (p === 'assistant') contenu = pageAssistant(a, b);
  else if (p === 'importer') { onglet = 'assistant'; contenu = pageImporter(); }
  else if (p === 'justificatifs') contenu = pageListe('j');
  else if (p === 'cv') contenu = pageCV();
  else if (p === 'reglages') contenu = pageReglages();
  else if (p === 'formation') { onglet = 'formations'; contenu = a === 'nouvelle' ? formFormation(null, b) : b === 'modifier' ? formFormation(a) : pageFormation(a); }
  else if (p === 'justificatif') { onglet = 'justificatifs'; contenu = a === 'nouveau' ? formJustificatif(null, b) : b === 'modifier' ? formJustificatif(a) : pageJustificatif(a); }
  else { onglet = ''; contenu = pageAccueil(); }
  $('#contenu').innerHTML = html`<div class="page">${contenu}</div>`;
  $('#nav').innerHTML = html`${ONGLETS.map(([h, i, t, grand]) => html`<a href="#/${h}" ${grand && brut('class="grand"')} ${(h === onglet || (h === 'justificatifs' && onglet === 'badges' && !matchMedia('(min-width: 960px)').matches)) && brut('aria-current="page"')}>${icone(i)}<span>${t}</span></a>`)}`;
  const titre = $('#contenu h1'); document.title = (titre && onglet !== '' ? titre.textContent + ' – ' : '') + 'DexCert';
  if ($('[data-form="justificatif"]')) montrerChoixFichier(b === 'modifier' ? a : '');
  if (p === 'reglages') montrerCorbeille();
  if (p === 'badges') imagesBadges();
  if (p === 'importer' && a === 'partage') lirePartage().catch(messageErreur);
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
  'vider-filtres'(b) { filtres[b.dataset.genre] = filtreVierge(); afficher(false); },
  'ouvrir-filtres'(b) { filtresOuverts = !filtresOuverts; $('#plus-filtres').hidden = !filtresOuverts; b.setAttribute('aria-expanded', filtresOuverts); },
  'graph-periode'(b) { graph.periode = b.value; graph.colonne = ''; redessinerGraphiques(); },
  'graph-mesure'(b) { graph.mesure = b.value; redessinerGraphiques(); },
  'graph-barre'(b) { const g = b.dataset.genre; graph[g] = graph[g] === b.dataset.cle ? '' : b.dataset.cle; redessinerGraphiques(); $(`[data-action="graph-barre"][data-cle="${b.dataset.cle}"]`)?.focus(); },
  'graph-colonne'(b) { choisirColonne(b.dataset.cle); $(`.colonne[data-cle="${b.dataset.cle}"]`)?.focus(); },
  'graph-objectif'(b) { mesureObjectif = b.value; $('#graph-objectif').innerHTML = graphObjectif(b.dataset.annee); },
  async 'lire-texte'(b) {
    const f = fichierDuForm, z = $('#lire-etat'); if (!f) return;
    z.textContent = 'Lecture en cours…';
    let texte;
    try { texte = await lireTexte(f, p => { z.textContent = `Lecture en cours… ${Math.round(p * 100)} %`; }); } finally { z.textContent = 'Lire le texte du document'; }
    const form = b.closest('form'); if (!form.isConnected) return;
    const t = reperer(texte), l = x => Object.fromEntries(x.map(v => [v, v])), dates = Object.fromEntries(t.dates.map(d => [d, dateFr(d)]));
    if (!t.lignes.length) throw refus('Aucun texte lisible dans ce document. Remplis la fiche à la main.');
    const champs = [['titre', 'Titre', l(t.lignes)], ['emetteur', 'Organisme émetteur', l(t.lignes)], ['date', "Date d'obtention", dates], ['expiration', 'Expiration', dates], ['reference', 'Numéro de référence', l(t.refs)], ['lien', 'Lien de vérification', l(t.liens)]].filter(c => Object.keys(c[2]).length);
    let pris = {};
    const v = await demander('Texte lu dans le document', html`<p>La lecture peut se tromper. Compare avec le document, puis choisis ce qu'il faut recopier dans la fiche.</p>
      ${champs.map(([n, nom, o]) => html`<div class="champ espace"><label for="o-${n}">${nom}</label><select id="o-${n}" data-ocr="${n}">${options(o, null, 'Ne pas remplir')}</select></div>`)}
      <details class="chiffres"><summary>Voir tout le texte</summary><p class="pre petit">${texte.trim().slice(0, 6000)}</p></details>`, [['', 'Annuler'], ['ok', 'Recopier mes choix', 'fort']], '', (_, d) => { pris = Object.fromEntries([...d.querySelectorAll('[data-ocr]')].filter(s => s.value).map(s => [s.dataset.ocr, s.value])); return Object.keys(pris).length ? '' : 'Choisis au moins un élément, ou annule.'; });
    if (!v) return;
    for (const n in pris) form.elements[n].value = pris[n];
    modifie = true; annoncer('Recopié. Relis la fiche avant de l\'enregistrer.');
  },
  async installer() { const i = installation; installation = null; i.prompt(); await i.userChoice; if (location.hash === '#/reglages') afficher(false); },
  async 'restaurer-corbeille'(b) { const x = await sortirCorbeille(b.dataset.id); afficher(false); annoncer(`« ${x.nom || x.titre} » est de retour`); },
  async 'vider-corbeille'() {
    const c = await lireCorbeille();
    if (!await confirmer('Vider la corbeille ?', `${pluriel(c.length, 'fiche supprimée', 'fiches supprimées')} et leurs documents seront effacés définitivement.`, 'Vider la corbeille')) return;
    await ecrire(m => c.forEach(x => m('reglages').delete(x.id))); afficher(false); annoncer('Corbeille vidée');
  },
  'choisir-fichier'() { $('#c-fichier').click(); },
  'retirer-fichier'() { fichierChoisi = null; retirerFichier = true; modifie = true; montrerChoixFichier(''); },
  async agrandir() { if (fichierOuvert?.type === 'application/pdf') return voirPdf(fichierOuvert); await demander('Document', html`<img src="${urlOuverte}" alt="Document agrandi">`, [['', 'Fermer']], 'image'); },
  'telecharger-fichier'() { if (fichierOuvert) telecharger(fichierOuvert.blob, fichierOuvert.nom); },
  async 'supprimer-formation'(b) {
    const f = trouverF(b.dataset.id), p = preuvesDe(f.id);
    if (!await confirmer('Supprimer cette formation ?', `« ${f.nom} » ira dans la corbeille pendant ${JOURS_CORBEILLE} jours.${p.length ? ` ${p.length > 1 ? `Ses ${p.length} justificatifs seront conservés, mais ne seront plus liés` : 'Son justificatif sera conservé, mais ne sera plus lié'} à une formation.` : ''}`, 'Supprimer')) return;
    const jete = f.demo ? null : { ...await versCorbeille('f', f), liens: p.map(j => j.id) };
    await ecrire(m => { if (jete) m('reglages').put(jete); m('formations').delete(f.id); for (const j of p) m('justificatifs').put({ ...j, formationId: null }); });
    await recharger(); location.replace('#/formations'); jete ? annoncer('Formation supprimée', 'Annuler', () => executer(async () => { await sortirCorbeille(jete.id); location.hash = '#/formation/' + f.id; })) : annoncer('Exemple supprimé');
  },
  async 'supprimer-justificatif'(b) {
    const j = trouverJ(b.dataset.id);
    if (!await confirmer('Supprimer ce justificatif ?', `« ${j.titre} »${j.fichierId ? ' et le document joint iront' : ' ira'} dans la corbeille pendant ${JOURS_CORBEILLE} jours.`, 'Supprimer')) return;
    const jete = await versCorbeille('j', j);
    await ecrire(m => { m('reglages').put(jete); m('justificatifs').delete(j.id); if (j.fichierId) m('fichiers').delete(j.fichierId); accorderPreuves(m, etat.justificatifs.filter(x => x.id !== j.id), j); });
    await recharger(); location.replace('#/justificatifs'); annoncer('Justificatif supprimé', 'Annuler', () => executer(async () => { await sortirCorbeille(jete.id); location.hash = '#/justificatif/' + j.id; }));
  },
  async exporter() { if (await exporter()) { afficher(false); annoncer('Sauvegarde exportée'); } },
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
    const v = await demander('Tout effacer ?', html`<p>${pluriel(etat.formations.length, 'formation')}, ${pluriel(etat.justificatifs.length, 'justificatif')} et tous les documents joints seront supprimés définitivement de cet appareil, corbeille comprise.</p><p>Sans sauvegarde exportée, aucun retour possible.</p><div class="champ espace"><label for="mot">Pour confirmer, écris EFFACER</label><input type="text" id="mot" autocomplete="off" autocapitalize="characters"></div>`, [['', 'Annuler'], ['export', "Exporter d'abord"], ['oui', 'Tout effacer', 'danger']], '', (x, d) => x === 'oui' && $('#mot', d).value.trim().toUpperCase() !== 'EFFACER' ? 'Écris EFFACER pour confirmer.' : '');
    if (v === 'export') return actions.exporter();
    if (v !== 'oui') return;
    await ecrire(m => { for (const n of ['formations', 'justificatifs', 'fichiers']) m(n).clear(); m('reglages').clear(); m('reglages').put({ id: 'general', nom: '', contact: '', exclus: [], derniereSauvegarde: '', modeleCV: 'sobre', objectifs: {} }); });
    await recharger(); afficher(false); annoncer('Portefeuille vidé');
  },
  async 'cv-tout'(b) {
    etat.reglages.exclus = b.value ? [] : [...vraies(), ...etat.justificatifs].map(x => x.id);
    document.querySelectorAll('[data-cv]').forEach(c => { c.checked = !!b.value; }); $('#feuille').innerHTML = feuilleCV(); await enregistrerReglages();
  },
  async pdf() {
    await saisirCV();
    const { blob, inconnus } = await genererPDF();
    const nom = sansAccent(etat.reglages.nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    telecharger(blob, `cv-formations${nom ? '-' + nom : ''}.pdf`);
    annoncer(inconnus.length ? `PDF créé, mais ces caractères n'existent pas dans sa police : ${inconnus.slice(0, 8).join(' ')}` : 'PDF créé');
  }
};
function redessinerGraphiques() { const z = $('#graphiques'); if (z) z.innerHTML = graphiques(); }
function choisirColonne(cle) {
  graph.colonne = cle;
  const z = $('#graph-objectif'); if (z) z.innerHTML = graphObjectif(cle.slice(0, 4)); else redessinerGraphiques();
}
async function enregistrerObjectifs(form) {
  const v = Object.fromEntries(new FormData(form)), err = {}, o = {};
  for (const k in MESURES) { const n = lireNombre(v[k], 99999); if (Number.isNaN(n) || (n !== null && k !== 'heures' && !Number.isInteger(n))) err[k] = 'Écris un nombre entier.'; else o[k] = n || 0; }
  if (!montrerErreurs(form, err)) return;
  etat.reglages.objectifs = { ...etat.reglages.objectifs, [form.dataset.annee]: o };
  await enregistrerReglages(); modifie = false; afficher(false); annoncer('Objectifs enregistrés');
}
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
  try { await travail(); } catch (e) { $('.annonce')?.remove(); await demander("Ça n'a pas fonctionné", html`<p>${messageErreur(e)}</p>`, [['', 'Fermer']]); }
  finally { occupe = false; if (bouton) bouton.disabled = false; }
}

document.addEventListener('click', e => {
  const filtre = e.target.closest('[data-filtre]');
  if (filtre) filtres[filtre.dataset.genre] = { ...filtreVierge(), [filtre.dataset.cle]: filtre.dataset.filtre };
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.tagName === 'A') e.preventDefault();
  executer(() => actions[b.dataset.action](b), b.tagName === 'BUTTON' ? b : null);
});
document.addEventListener('keydown', e => {
  if (!['Enter', ' '].includes(e.key)) return;
  const c = e.target.closest?.('.colonne');
  if (c) { e.preventDefault(); actions['graph-colonne'](c); }
  if (e.key === 'Enter' && e.target.matches?.('#dialogue input')) { e.preventDefault(); $('#dialogue .bouton.fort')?.click(); }
});
document.addEventListener('pointerover', e => { // survol à la souris : lire une colonne sans cliquer
  if (e.pointerType !== 'mouse') return;
  const c = e.target.closest?.('.colonne'); if (c && !c.classList.contains('choisie')) choisirColonne(c.dataset.cle);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector('button:not([type="button"])');
  if (f.dataset.form === 'formation') executer(() => enregistrerFormation(f), b);
  else if (f.dataset.form === 'justificatif') executer(() => enregistrerJustificatif(f), b);
  else if (f.dataset.form === 'objectifs') executer(() => enregistrerObjectifs(f), b);
});
document.addEventListener('input', e => {
  const c = e.target, z = c.closest('.filtres');
  if (z) { filtres[z.dataset.genre][c.name] = c.value; $('#resultats').innerHTML = resultats(z.dataset.genre); const n = actifs(filtres[z.dataset.genre]); $('#nb-filtres').textContent = n ? `Filtres (${n})` : 'Filtres'; return; }
  const f = c.closest('form');
  if (f?.dataset.form === 'cv') { saisirCV().catch(messageErreur); return; }
  if (f && c.type !== 'file') modifie = true;
});
document.addEventListener('change', e => {
  const c = e.target;
  if (c.name === 'modeleCV') { etat.reglages.modeleCV = c.value; $('#feuille').outerHTML = blocFeuille(); enregistrerReglages().catch(messageErreur); }
  if (c.dataset.cv) {
    const x = new Set(etat.reglages.exclus); c.checked ? x.delete(c.dataset.cv) : x.add(c.dataset.cv);
    etat.reglages.exclus = [...x]; $('#feuille').innerHTML = feuilleCV(); enregistrerReglages().catch(messageErreur);
  }
  if (c.id === 'c-fichier' && c.files[0]) {
    const f = c.files[0], err = $('#e-fichier'), id = c.closest('form').dataset.id; c.value = ''; err.hidden = true;
    executer(async () => {
      try {
        const p = await preparerFichier(f); fichierChoisi = p; modifie = true; await montrerChoixFichier(id);
        if (p.protege) annoncer('PDF protégé par un mot de passe : il sera gardé, mais sans aperçu.');
        if (p.reduit) annoncer(`Image trop lourde : réduite à ${poids(p.fichier.taille)}`);
      } catch (x) { err.textContent = x.message?.startsWith('!') ? x.message.slice(1) : "Ce fichier n'a pas pu être lu. Choisis-en un autre."; err.hidden = false; }
    });
  }
  if (c.id === 'fichier-import' && c.files[0]) {
    const f = c.files[0]; c.value = '';
    executer(async () => {
      const s = await lireSauvegarde(f);
      if (!s) return;
      const v = await demander('Importer cette sauvegarde ?', html`<p>Elle contient ${pluriel(s.formations.length, 'formation')} et ${pluriel(s.justificatifs.length, 'justificatif')}.</p><p><strong>Fusionner</strong> garde tes données actuelles et ajoute celles du fichier. Une fiche présente des deux côtés prend la version du fichier.</p><p><strong>Tout remplacer</strong> met d'abord tes fiches actuelles à la corbeille, puis installe celles du fichier.</p>`, [['', 'Annuler'], ['fusion', 'Fusionner', 'fort'], ['remplacer', 'Tout remplacer', 'danger']]);
      if (!v) return;
      if (v === 'remplacer' && (etat.formations.length || etat.justificatifs.length) && !await confirmer('Remplacer toutes tes données ?', `${pluriel(etat.formations.length, 'formation')} et ${pluriel(etat.justificatifs.length, 'justificatif')} iront à la corbeille pendant ${JOURS_CORBEILLE} jours, puis la sauvegarde prendra leur place.`, 'Tout remplacer')) return;
      await restaurer(s, v === 'remplacer'); afficher(false); annoncer('Sauvegarde importée');
    });
  }
});

/* ---------- Démarrage ---------- */
let installation = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installation = e; if (location.hash === '#/reglages') afficher(false); });
canal?.addEventListener('message', async () => {
  if (!bdd) return;
  await recharger().catch(console.error);
  if (!modifie && !occupe && !$('#dialogue').open && !$('form[data-form]') && !/^#\/(importer|assistant)/.test(location.hash)) afficher(false);
});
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
    purgerCorbeille().catch(console.error);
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
