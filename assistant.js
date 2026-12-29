/* DexCert 3.0 : échange avec ChatGPT par copier-coller, et Assistant DexCert.
   DexCert ne contient aucune IA et n'est pas connecté à ChatGPT : il prépare une demande, puis lit et contrôle la réponse collée. */
'use strict';

/* ---------- Format d'échange ---------- */
const FORMAT_ECHANGE = 'dexcert-fiches';
const STATUT_ECHANGE = { afaire: 'a_faire', encours: 'en_cours', suivie: 'suivie', terminee: 'terminee', abandonnee: 'abandonnee' };
const normCle = s => sansAccent(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const table = o => Object.fromEntries(Object.entries(o).flatMap(([k, l]) => [k, ...l.split(' ').filter(Boolean)].map(x => [x, k])));
/* Noms de champs acceptés, avec leurs équivalents courants. */
const CLES = table({
  id_dexcert: '', source: '', type: 'type_de_justificatif type_justificatif type_de_preuve type_preuve justificatif',
  titre: 'nom nom_exact nom_de_la_formation nom_exact_de_la_formation formation title name intitule', createur: 'createur_du_contenu auteur creator author',
  organisme_formation: 'organisme organisme_de_formation provider plateforme', organisme_emetteur: 'emetteur organisme_qui_delivre_le_justificatif issuer delivre_par',
  domaine: 'categorie category domain', date_debut: 'debut date_de_debut start_date', date_fin: 'fin date_de_fin end_date', date_obtention: 'obtenu_le date_d_obtention issue_date date_obtained',
  date_expiration: 'expiration date_d_expiration expiry_date', duree_heures: 'duree duree_en_heures duree_reelle duration duration_hours', langue: 'language', prix_euros: 'prix prix_paye price cout',
  statut: 'status avancement', quiz_reussi: 'quiz', url_formation: 'url lien lien_de_la_formation page_officielle lien_officiel', url_verification: 'lien_de_verification verification_url',
  numero_reference: 'reference numero_de_reference credential_id', competences_proposees: 'competences competences_acquises competences_associees skills', description: 'description_personnelle resume',
  description_cv: 'description_pour_le_cv description_pour_mon_cv', preuve_obtenue: 'justificatif_obtenu obtenu'
});
const STATUTS_LUS = table({ afaire: 'a_faire prevue planifiee to_do todo planned not_started non_commencee', encours: 'en_cours commencee in_progress started', suivie: 'suivi etudiee', terminee: 'termine finie fini completed complete finished achevee', abandonnee: 'abandonne arretee dropped' });
const TYPES_LUS = table({ badge: 'badge_numerique digital_badge', certificat: 'certificat_de_formation certificate', attestation: 'attestation_de_reussite', diplome: 'diploma degree', pro: 'certification certification_professionnelle professional_certification', aucun: 'aucune formation cours course none non' });
const DOMAINES_LUS = { ...table({ ia: 'ai intelligence_artificielle_generative machine_learning', informatique: 'cloud cybersecurite computer_science', programmation: 'developpement code coding', energie: 'energies energy', hydrogene: 'hydrogen', environnement: 'climat climate environment', sciences: 'science', ingenierie: 'engineering', projet: 'project_management management', autres: 'autre other' }), ...Object.fromEntries(Object.entries(DOMAINES).map(([k, v]) => [normCle(v), k])) };
const MOTS_DOMAINE = {
  hydrogene: 'hydrogen electrolys', ia: 'intelligence_artificielle generative machine_learning deep_learning prompt llm chatgpt _ai_ _ia_', programmation: 'programm python javascript developpe coding _code_ html',
  environnement: 'climat carbon net_zero environnement biodiversit durable ecolog', energie: 'energie energy solaire eolien nucleaire photovolt', projet: 'gestion_de_projet project_management agile scrum',
  informatique: 'informatique cloud reseau cyber linux donnees database', ingenierie: 'ingenier engineer mecanique electrotech', sciences: 'physique chimie biolog mathemati science'
};
/* Classement par mots-clés : une simple suggestion, sans IA. */
function devinerDomaine(texte) {
  const t = '_' + normCle(texte) + '_';
  let mieux = '', max = 0;
  for (const [d, mots] of Object.entries(MOTS_DOMAINE)) { const n = mots.split(' ').filter(m => t.includes(m)).length; if (n > max) { max = n; mieux = d; } }
  return mieux;
}

/* Une fiche DexCert vers le format d'échange. prive = false : sans numéro de référence ni lien de vérification. */
function versEchange(f, prive = false) {
  const j = preuvesDe(f.id)[0], o = {
    source: 'DexCert', id_dexcert: f.id, type: j?.type || f.preuveVisee || 'aucun', titre: f.nom, createur: f.createur, organisme_formation: f.organisme, organisme_emetteur: j?.emetteur || f.emetteur,
    domaine: DOMAINES[f.domaine], date_debut: f.debut, date_fin: f.fin, date_obtention: j?.date || '', date_expiration: j?.expiration || '', duree_heures: f.duree, langue: f.langue, prix_euros: f.prix,
    statut: STATUT_ECHANGE[f.statut], quiz_reussi: f.quiz, url_formation: f.url, url_verification: '', competences_proposees: f.competences, description: f.description, description_cv: f.descriptionCV, preuve_obtenue: !!j
  };
  if (prive) { o.url_verification = j?.lien || ''; o.numero_reference = j?.reference || ''; }
  else delete o.url_verification;
  return o;
}
function justificatifVersEchange(j) {
  return { source: 'DexCert', id_dexcert: j.id, type: j.type, titre: j.titre, organisme_formation: j.emetteur, organisme_emetteur: j.emetteur, domaine: DOMAINES[j.domaine], date_obtention: j.date, date_expiration: j.expiration, statut: 'terminee', url_verification: j.lien, numero_reference: j.reference, competences_proposees: j.competences, description: j.description, preuve_obtenue: true };
}
function toutEchange() {
  const fiches = vraies().flatMap(f => { const l = preuvesDe(f.id); return [versEchange(f, true), ...l.slice(1).map(justificatifVersEchange)]; });
  return { format: FORMAT_ECHANGE, version: 1, fiches: [...fiches, ...etat.justificatifs.filter(j => !j.formationId).map(justificatifVersEchange)] };
}

/* ---------- Lecture de ce qui est collé ---------- */
/* Trouve les blocs { } et [ ] équilibrés, même au milieu d'une phrase ou d'un bloc de code. */
function blocsJSON(t) {
  const blocs = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== '{' && t[i] !== '[') continue;
    let prof = 0, chaine = false, fin = -1;
    for (let k = i; k < t.length; k++) {
      const c = t[k];
      if (chaine) { if (c === '\\') k++; else if (c === '"') chaine = false; continue; }
      if (c === '"') chaine = true; else if (c === '{' || c === '[') prof++; else if ((c === '}' || c === ']') && --prof === 0) { fin = k; break; }
    }
    if (fin < 0) { blocs.push(null); break; }
    blocs.push(t.slice(i, fin + 1)); i = fin;
  }
  return blocs;
}
function parserSouple(s) {
  const propre = x => x.replace(/,\s*([}\]])/g, '$1');
  for (const essai of [s, propre(s)]) try { return JSON.parse(essai); } catch { /* essai suivant */ }
  return undefined;
}
function lireJSON(texte) {
  let t = texte.replace(/\u00a0/g, ' ');
  // Certains claviers changent les guillemets droits en guillemets courbes.
  if (!t.includes('"') && /[“”]/.test(t)) t = t.replace(/[“”„]/g, '"');
  const sortie = [];
  for (const b of blocsJSON(t)) {
    if (b === null) throw refus('Le JSON est coupé : il manque la fin. Copie la réponse entière, puis recommence.');
    const v = parserSouple(b);
    if (v === undefined) { if (/^\{|^\[\s*\{/.test(b)) throw refus("Ce JSON contient une erreur d'écriture. Demande à ChatGPT de le corriger, puis colle-le à nouveau."); continue; }
    const vider = x => {
      if (Array.isArray(x)) x.forEach(vider);
      else if (x && typeof x === 'object') {
        if (x.application === 'DexCert') throw refus("C'est une sauvegarde complète de DexCert. Utilise « Importer une sauvegarde » dans les réglages.");
        const dedans = ['fiches', 'formations', 'badges', 'certificats', 'items'].filter(k => Array.isArray(x[k]));
        if (dedans.length) dedans.forEach(k => vider(x[k])); else sortie.push(Object.fromEntries(Object.entries(x).map(([k, y]) => [CLES[normCle(k)] || normCle(k), y])));
      }
    };
    vider(v);
  }
  return sortie;
}
/* Texte simple : des lignes « Nom : valeur ». Sinon, quelques repères seulement. */
function lireLignes(texte) {
  const fiches = []; let f = null, derniere = '', etiquettes = 0;
  for (const brute of texte.split(/\r?\n/)) {
    const l = brute.replace(/\*\*|__|`/g, '').replace(/^\s*(?:[-*•#>]+|\d+[.)])\s*/, '').trim(), m = l.match(/^([^:]{2,45}?)\s*:\s*(.*)$/), cle = m && CLES[normCle(m[1])];
    if (cle) {
      if (!f || (cle === 'titre' && f.titre)) { f = {}; fiches.push(f); }
      f[cle] = m[2].trim(); derniere = cle; etiquettes++;
    } else if (f && l && ['description', 'description_cv', 'competences_proposees'].includes(derniere)) f[derniere] += (f[derniere] ? '\n' : '') + l;
    else if (!l) derniere = derniere === 'competences_proposees' && f && !f[derniere] ? derniere : '';
  }
  if (etiquettes >= 2 && fiches.some(x => x.titre)) return { fiches, libre: false };
  const r = reperer(texte), duree = sansAccent(texte).match(/(\d+(?:[.,]\d+)?)\s*(?:h\b|heures?\b|hours?\b)/);
  if (!r.lignes.length) throw refus('Aucune information lisible dans ce texte.');
  return { fiches: [{ titre: r.lignes[0], url_formation: r.liens[0] || '', duree_heures: duree ? duree[1] : '', dates_trouvees: r.dates }], libre: true };
}

/* ---------- Contrôle : chaque champ est vérifié, rien n'est enregistré ici ---------- */
const NOMS_CHAMPS = { nom: 'Nom exact', organisme: 'Organisme de formation', createur: 'Créateur du contenu', emetteur: 'Organisme émetteur', domaine: 'Domaine', statut: 'Statut', debut: 'Date de début', fin: 'Date de fin', duree: 'Durée réelle', langue: 'Langue', prix: 'Prix payé', quiz: 'Quiz réussi', url: 'Page officielle', preuveVisee: 'Justificatif visé', description: 'Description', descriptionCV: 'Description pour le CV', titre: 'Titre', type: 'Type', date: "Date d'obtention", expiration: 'Expiration', lien: 'Lien de vérification', reference: 'Numéro de référence' };
const LIENS_CHAMPS = ['url', 'lien'];
function valeurChamp(c, v) {
  if (v === null || v === undefined || v === '' || v === false) return '';
  if (c === 'domaine') return DOMAINES[v]; if (c === 'statut') return STATUTS[v]; if (c === 'type' || c === 'preuveVisee') return TYPES[v];
  if (['debut', 'fin', 'date', 'expiration'].includes(c)) return dateFr(v);
  if (c === 'duree') return nombre(v) + ' h'; if (c === 'prix') return prix(v); if (c === 'quiz') return 'Oui';
  return String(v);
}
const vrai = v => v === true || (typeof v === 'string' && ['oui', 'vrai', 'true', 'yes'].includes(sansAccent(v).trim()));
function controlerFiche(o, source) {
  const alertes = [], txt = (k, max) => ['string', 'number'].includes(typeof o[k]) ? String(o[k]).trim().slice(0, max) : '';
  const vide = t => /^(non (renseigne|precise|connu)e?s?|inconnue?|n\/?a|null|aucune? information|-)\.?$/i.test(sansAccent(t)) ? '' : t;
  const T = (k, max = 200) => vide(txt(k, max));
  const date = k => {
    const t = T(k, 60); if (!t) return '';
    const d = dateValide(t.slice(0, 10)) ? t.slice(0, 10) : reperer(t).dates[0];
    if (!d) alertes.push(`${{ date_debut: 'Date de début', date_fin: 'Date de fin', date_obtention: "Date d'obtention", date_expiration: 'Expiration' }[k]} illisible (« ${t.slice(0, 30)} ») : laissée vide.`);
    return d || '';
  };
  const nb = (k, nom, max) => {
    if (o[k] === null || o[k] === undefined || T(k) === '') return null;
    const m = sansAccent(T(k)).replace(',', '.').match(/^\s*(\d+(?:\.\d+)?)\s*(h|heures?|hours?|€|eur|euros?)?\s*$/);
    if (k === 'prix_euros' && /^gratuit|^free/.test(sansAccent(T(k)))) return 0;
    if (!m || +m[1] > max) { alertes.push(`${nom} illisible (« ${T(k).slice(0, 30)} ») : laissé vide.`); return null; }
    return +m[1];
  };
  const lien = (k, nom) => { const t = T(k, 2000).replace(/^\[[^\]]*\]\((.*)\)$/, '$1'); if (!t) return ''; const u = lienSur(t); if (!u) alertes.push(`${nom} incorrect : laissé vide.`); return u; };
  const liste = v => (Array.isArray(v) ? v : typeof v === 'string' ? vide(v.trim()).split(/\n|,|;/) : []).filter(x => typeof x === 'string').map(x => x.replace(/^\s*[-*•]\s*/, '').trim().slice(0, 200)).filter(Boolean);

  const v = { nom: T('titre'), organisme: T('organisme_formation'), createur: T('createur'), emetteur: T('organisme_emetteur'), description: T('description', 4000), descriptionCV: T('description_cv', 1000), langue: T('langue', 80), debut: date('date_debut'), fin: date('date_fin'), duree: nb('duree_heures', 'Durée', 99999), prix: nb('prix_euros', 'Prix', 9999999), url: lien('url_formation', 'Lien de la formation'), quiz: vrai(o.quiz_reussi) };
  if (!v.organisme && v.emetteur) { v.organisme = v.emetteur; alertes.push("Organisme de formation absent : l'organisme émetteur est proposé."); }
  if (v.debut && v.fin && v.fin < v.debut) { alertes.push('La fin est avant le début : dates laissées vides.'); v.debut = v.fin = ''; }
  v.statut = STATUTS_LUS[normCle(T('statut'))] || '';
  if (T('statut') && !v.statut) alertes.push(`Statut inconnu (« ${T('statut').slice(0, 30)} ») : choisis-le.`);
  if (v.statut === 'terminee' && v.fin > aujourdhui()) { alertes.push('Date de fin dans le futur pour une formation terminée : laissée vide.'); v.fin = ''; }
  if (v.statut === 'afaire' && v.quiz) { alertes.push('Quiz réussi ignoré : la formation est à faire.'); v.quiz = false; }
  v.domaine = DOMAINES_LUS[normCle(T('domaine'))] || '';
  if (!v.domaine) { v.domaine = devinerDomaine([v.nom, v.description, T('domaine')].join(' ')); alertes.push(v.domaine ? `Domaine ${T('domaine') ? 'inconnu' : 'absent'} : « ${DOMAINES[v.domaine]} » est suggéré d'après les mots du texte.` : 'Domaine à choisir.'); }
  const type = TYPES_LUS[normCle(T('type'))];
  if (T('type') && !type) alertes.push(`Type de justificatif inconnu (« ${T('type').slice(0, 30)} ») : ignoré.`);
  v.preuveVisee = type && type !== 'aucun' ? type : '';
  const obtention = date('date_obtention'), expiration = date('date_expiration');
  let preuve = null;
  if (vrai(o.preuve_obtenue)) {
    if (!v.preuveVisee) alertes.push('Preuve annoncée comme obtenue, mais sans type reconnu : aucun justificatif proposé.');
    else preuve = { type: v.preuveVisee, date: obtention && obtention <= aujourdhui() ? obtention : '', expiration, lien: lien('url_verification', 'Lien de vérification'), reference: T('numero_reference'), confirme: false };
    if (obtention > aujourdhui()) alertes.push("Date d'obtention dans le futur : laissée vide.");
  } else if (obtention) alertes.push("Date d'obtention ignorée : la fiche indique que la preuve n'est pas obtenue.");
  if (o.dates_trouvees?.length) alertes.push(`Dates vues dans le texte : ${o.dates_trouvees.slice(0, 4).map(dateFr).join(', ')}. Elles ne sont pas placées toutes seules.`);
  const connu = etat.formations.flatMap(f => f.competences);
  const competences = [...new Set(liste(o.competences_proposees))].slice(0, 30);
  return { v, preuve, competences, alertes, touches: [], source: (T('source', 40) || source), idDexcert: T('id_dexcert', 64), inclure: true, mode: 'nouveau', existant: null, choix: [] };
}
const cleFiche = v => cleOrg(v.nom) + '|' + cleOrg(v.organisme);
const CHAMPS_F = ['nom', 'organisme', 'createur', 'emetteur', 'domaine', 'statut', 'debut', 'fin', 'duree', 'langue', 'prix', 'quiz', 'url', 'preuveVisee', 'description', 'descriptionCV'];
const estVide = x => x === '' || x === null || x === undefined || x === false;
const differences = f => CHAMPS_F.filter(c => !estVide(f.v[c]) && f.v[c] !== f.existant[c]);
function chercherDoublons(fiches) {
  const vues = new Set();
  for (const f of fiches) {
    const c = cleFiche(f.v), parId = f.idDexcert && trouverF(f.idDexcert), memeNom = f.v.nom ? etat.formations.filter(x => cleOrg(x.nom) === cleOrg(f.v.nom)) : [];
    const pareil = memeNom.find(x => !x.demo && cleFiche(x) === c);
    f.existant = parId && !parId.demo ? parId : pareil || null;
    if (f.existant) {
      f.mode = parId ? 'completer' : 'ignorer'; // sans demande explicite, un doublon n'est pas importé
      f.choix = differences(f).filter(k => estVide(f.existant[k])); // seuls les champs vides sont cochés d'avance
    } else if (f.v.nom && vues.has(c)) { f.mode = 'ignorer'; f.repete = true; }
    else if (memeNom.some(x => x.demo)) f.alertes.push("Un exemple de démonstration porte déjà ce nom. La fiche importée sera une vraie fiche ; l'exemple se supprime dans les réglages.");
    else if (memeNom.length) f.alertes.push(`Une fiche du même nom existe déjà chez « ${memeNom[0].organisme} ».`);
    const dejaJ = etat.justificatifs.find(j => f.preuve && j.type === f.preuve.type && (j.id === f.idDexcert || (cleOrg(j.titre) === cleOrg(f.v.nom) && cleOrg(j.emetteur) === cleOrg(f.v.emetteur || f.v.organisme)) || (f.existant && j.formationId === f.existant.id)));
    if (dejaJ) { f.preuve = null; if (!f.existant) { f.mode = 'ignorer'; f.justificatifConnu = dejaJ; } }
    if (f.v.nom) vues.add(c);
  }
  return fiches;
}

/* ---------- Page « Importer depuis ChatGPT » ---------- */
const importation = { zone: 'json', texte: '', json: '', fiches: null, libre: false };
function analyser() {
  const t = importation[importation.zone].trim();
  if (!t) throw refus('Colle d\'abord la réponse de ChatGPT.');
  if (t.length > 500000) throw refus('Ce texte est trop long. Colle les fiches en plusieurs fois.');
  let objets = [], source = 'JSON collé'; importation.libre = false;
  if (importation.zone === 'json' || /[{[]\s*[{"“]/.test(t)) objets = lireJSON(t);
  if (!objets.length) {
    if (importation.zone === 'json') throw refus('Aucune fiche JSON trouvée. Si c\'est du texte ordinaire, colle-le dans « Texte ».');
    const l = lireLignes(t); objets = l.fiches; importation.libre = l.libre; source = 'Texte collé';
  }
  if (objets.length > 200) throw refus(`Il y a ${objets.length} fiches, la limite est de 200 à la fois.`);
  importation.fiches = chercherDoublons(objets.map(o => controlerFiche(o, source)));
}
function pageImporter() {
  const i = importation, n = i.fiches?.length;
  return html`<a class="retour" href="#/assistant">${icone('retour')}Assistant</a>
  <h1 tabindex="-1">Importer depuis ChatGPT</h1>
  <p class="doux">Copie la réponse de ChatGPT, colle-la ici, contrôle, puis ajoute. Rien n'est enregistré avant ta confirmation.</p>
  <section class="panneau bloc-import">
    ${segments([['json', 'JSON'], ['texte', 'Texte']], i.zone, 'data-action="import-zone"')}
    <label for="zone-collage">${i.zone === 'json' ? 'Colle le JSON' : 'Colle le texte'}</label>
    <textarea id="zone-collage" data-collage spellcheck="false" autocapitalize="off" placeholder="${i.zone === 'json' ? '{ "titre": "…", "organisme_formation": "…" }' : 'Titre : …\nOrganisme : …\nDurée : …'}">${i[i.zone]}</textarea>
    <div class="actions"><button type="button" class="bouton" data-action="import-coller">${icone('coller')}Coller</button><button type="button" class="bouton" data-action="import-fichier">${icone('fichier')}Ouvrir un fichier</button><button type="button" class="bouton fort" data-action="import-analyser">${icone('recherche')}Analyser les informations</button></div>
    <input type="file" class="cache" id="fichier-fiches" accept="application/json,text/plain,.json,.txt" tabindex="-1" aria-label="Choisir un fichier de fiches"></section>
  <div id="apercu-import">${i.fiches && html`<section class="bloc"><h2 id="titre-apercu" tabindex="-1">${n > 1 ? `${n} fiches détectées` : 'Fiche détectée'}</h2>
    ${i.libre && html`<p class="note">Ce texte n'a pas de rubriques claires : DexCert a seulement repéré un titre, un lien et une durée, sans IA. Pour une fiche complète, <a href="#/assistant/convertir">fais-le convertir par ChatGPT</a>.</p>`}
    <p class="note">Ces informations sont proposées, pas vérifiées. Elles seront marquées « À vérifier » jusqu'à ce que tu les confirmes.</p>
    ${i.fiches.map(ficheImport)}
    <p class="erreur" id="erreur-import" role="alert" hidden></p>
    <div class="barre-form"><button type="button" class="bouton" data-action="import-annuler">Annuler</button><button type="button" class="bouton fort" data-action="import-ajouter">${icone('plus')}Ajouter à DexCert</button></div></section>`}</div>`;
}
function ficheImport(f, i) {
  const { v } = f, err = f.erreurs || {}, id = c => `imp-${i}-${c}`;
  const sais = (c, l) => html`<div class="champ"><label for="${id(c)}">${l}</label><input id="${id(c)}" type="text" maxlength="200" value="${v[c]}" data-imp="${i}" data-champ="${c}" ${err[c] && brut('aria-invalid="true"')} autocomplete="off">${err[c] && html`<p class="erreur">${err[c]}</p>`}</div>`;
  const sel = (c, l, o) => html`<div class="champ"><label for="${id(c)}">${l}</label><select id="${id(c)}" data-imp="${i}" data-champ="${c}" ${err[c] && brut('aria-invalid="true"')}>${options(o, v[c], 'Choisir…')}</select>${err[c] && html`<p class="erreur">${err[c]}</p>`}</div>`;
  const autres = ['createur', 'emetteur', 'debut', 'fin', 'duree', 'langue', 'prix', 'quiz', 'url', 'description', 'descriptionCV'].map(c => [NOMS_CHAMPS[c], valeurChamp(c, v[c])]);
  const doublon = f.existant || f.repete || f.justificatifConnu;
  return html`<article class="panneau fiche-import ${f.mode === 'ignorer' ? 'ignoree' : ''}">
    <h3>${v.nom || 'Fiche sans titre'}</h3>
    ${doublon && html`<div class="doublon"><p class="etat alerte">${icone('alerte')}${f.existant ? `Déjà dans DexCert : « ${f.existant.nom} »` : f.justificatifConnu ? `Justificatif déjà dans DexCert : « ${f.justificatifConnu.titre} »` : 'En double dans ce que tu as collé'}</p>
      <div class="champ"><label for="${id('mode')}">Que faire ?</label><select id="${id('mode')}" data-imp-mode="${i}">${options({ ignorer: 'Ne pas importer', ...(f.existant && { completer: 'Compléter la fiche existante' }), nouveau: 'Ajouter quand même une nouvelle fiche' }, f.mode)}</select></div></div>`}
    ${f.alertes.length > 0 && f.mode !== 'ignorer' && html`<ul class="alertes">${f.alertes.map(a => html`<li>${a}</li>`)}</ul>`}
    ${f.mode === 'nouveau' && html`${sais('nom', 'Titre')}${sais('organisme', 'Organisme de formation')}<div class="deux">${sel('domaine', 'Domaine', DOMAINES)}${sel('statut', 'Statut', STATUTS)}</div>
      ${infos([...autres, ['Justificatif visé', v.preuveVisee && !f.preuve && TYPES[v.preuveVisee] + ', pas obtenu']])}`}
    ${f.mode === 'completer' && (differences(f).length ? html`<fieldset class="diff"><legend>Coche ce que tu veux changer</legend>${differences(f).map(c => html`<label class="case"><input type="checkbox" data-imp-diff="${i}" value="${c}" ${f.choix.includes(c) && brut('checked')}><span><strong>${NOMS_CHAMPS[c]}</strong><br><span class="aide">${estVide(f.existant[c]) ? 'Vide pour le moment' : `Actuel : ${valeurChamp(c, f.existant[c])}`}</span><br>Proposé : ${valeurChamp(c, v[c])}</span></label>`)}</fieldset>` : html`<p class="doux">Aucun champ différent de la fiche existante.</p>`)}
    ${f.mode !== 'ignorer' && f.competences.length > 0 && html`<p><strong>Compétences proposées</strong><br><span class="doux">${f.competences.join(', ')}</span><br><span class="aide">Tu choisiras plus tard celles que tu as vraiment : elles n'iront pas dans le CV avant.</span></p>`}
    ${f.mode !== 'ignorer' && f.preuve && html`<div class="preuve-import"><label class="case"><input type="checkbox" data-imp-preuve="${i}" ${f.preuve.confirme && brut('checked')}><span><strong>J'ai réellement obtenu ce justificatif</strong><br><span class="aide">${TYPES[f.preuve.type]}. Sans cette confirmation, seule la formation est ajoutée.</span></span></label>
      ${f.preuve.confirme && html`<div class="champ"><label for="${id('date')}">Date d'obtention</label><input type="date" id="${id('date')}" value="${f.preuve.date}" data-imp-date="${i}" ${err.date && brut('aria-invalid="true"')}>${err.date && html`<p class="erreur">${err.date}</p>`}</div>`}</div>`}
  </article>`;
}
function redessinerFiche(i) {
  const a = document.querySelectorAll('.fiche-import')[i], z = document.createElement('div');
  z.innerHTML = ficheImport(importation.fiches[i], i); a.replaceWith(z.firstElementChild);
}
function verifierImport() {
  let ok = true;
  for (const f of importation.fiches) {
    const e = f.erreurs = {};
    if (f.mode === 'nouveau') {
      if (!f.v.nom.trim()) e.nom = 'Titre manquant.';
      if (!f.v.organisme.trim()) e.organisme = 'Organisme manquant.';
      if (!f.v.domaine) e.domaine = 'Choisis un domaine.';
      if (!f.v.statut) e.statut = 'Choisis le statut.';
      else if (f.v.statut === 'afaire' && f.preuve?.confirme) e.statut = 'Une formation à faire ne peut pas avoir de preuve obtenue.';
      else if (f.v.statut === 'afaire' && f.v.quiz) f.v.quiz = false;
      if (f.v.statut === 'terminee' && f.v.fin > aujourdhui()) f.v.fin = '';
    }
    if (f.mode === 'completer') {
      const r = { ...f.existant, ...Object.fromEntries(f.choix.map(c => [c, f.v[c]])) };
      if (r.debut && r.fin && r.fin < r.debut) e.diff = 'Avec ces choix, la fin serait avant le début.';
      else if (r.statut === 'afaire' && (r.quiz || f.preuve?.confirme || preuvesDe(r.id).length)) e.diff = 'Avec ces choix, une formation à faire aurait un quiz ou une preuve.';
      else if (r.statut === 'terminee' && r.fin > aujourdhui()) e.diff = 'Avec ces choix, une formation terminée finirait dans le futur.';
    }
    if (f.mode !== 'ignorer' && f.preuve?.confirme) {
      if (!f.preuve.date || !dateValide(f.preuve.date)) e.date = "Indique la date d'obtention.";
      else if (f.preuve.date > aujourdhui()) e.date = 'Cette date est dans le futur.';
    }
    if (Object.keys(e).length) ok = false;
  }
  return ok;
}
async function ajouterImport() {
  const l = importation.fiches, z = () => $('#erreur-import');
  const bon = verifierImport();
  l.forEach((_, i) => redessinerFiche(i));
  if (!bon) {
    const diff = l.map(f => f.erreurs.diff).filter(Boolean);
    z().textContent = diff[0] || 'Complète les champs signalés, puis recommence.'; z().hidden = false;
    ($('.fiche-import [aria-invalid]') || z()).scrollIntoView({ block: 'center' }); return;
  }
  const nouvelles = l.filter(f => f.mode === 'nouveau'), completees = l.filter(f => f.mode === 'completer' && (f.choix.length || f.competences.length || f.preuve?.confirme)), preuves = l.filter(f => f.mode !== 'ignorer' && f.preuve?.confirme);
  if (!nouvelles.length && !completees.length) { z().textContent = 'Rien à ajouter : toutes les fiches sont ignorées ou sans changement.'; z().hidden = false; return; }
  const ecrases = completees.flatMap(f => f.choix.filter(c => !estVide(f.existant[c])));
  const resume = [nouvelles.length && pluriel(nouvelles.length, 'nouvelle formation', 'nouvelles formations'), completees.length && pluriel(completees.length, 'fiche complétée', 'fiches complétées'), preuves.length && pluriel(preuves.length, 'justificatif obtenu', 'justificatifs obtenus')].filter(Boolean);
  if (await demander('Ajouter à DexCert ?', html`<ul>${resume.map(r => html`<li>${r}</li>`)}</ul>${ecrases.length > 0 && html`<p><strong>${pluriel(ecrases.length, 'valeur actuelle sera remplacée', 'valeurs actuelles seront remplacées')}</strong> : ${[...new Set(ecrases)].map(c => NOMS_CHAMPS[c]).join(', ')}.</p>`}<p>Tout sera marqué « À vérifier ».</p>`, [['', 'Annuler'], ['oui', 'Ajouter à DexCert', 'fort']]) !== 'oui') return;
  const cree = Date.now(), ecrF = [], ecrJ = [];
  l.forEach((f, i) => {
    if (f.mode === 'ignorer') return;
    const origine = { source: f.source, le: aujourdhui() }; let fiche;
    if (f.mode === 'nouveau') {
      const v = { ...f.v, nom: f.v.nom.trim(), organisme: f.v.organisme.trim() };
      fiche = { ...FORMATION_VIDE, ...v, id: nouvelId(), demo: false, cree: cree + i, origine, competencesProposees: f.competences, aVerifier: CHAMPS_F.filter(c => !estVide(v[c]) && !f.touches.includes(c)) };
    } else {
      const base = ecrF.find(x => x.id === f.existant.id) || trouverF(f.existant.id); if (!base) return;
      const comp = f.competences.filter(c => !base.competences.some(x => cleOrg(x) === cleOrg(c)));
      fiche = { ...base, ...Object.fromEntries(f.choix.map(c => [c, f.v[c]])), origine, competencesProposees: [...new Set([...(base.competencesProposees || []), ...comp])], aVerifier: [...new Set([...(base.aVerifier || []), ...f.choix])] };
      if (ecrF.includes(base)) ecrF.splice(ecrF.indexOf(base), 1);
    }
    if (f.preuve?.confirme) {
      const p = f.preuve, j = { ...JUSTIFICATIF_VIDE, id: nouvelId(), type: p.type, titre: fiche.nom, emetteur: fiche.emetteur || fiche.organisme, date: p.date, expiration: p.expiration >= p.date ? p.expiration : '', domaine: fiche.domaine, formationId: fiche.id, lien: p.lien, reference: p.reference, cree: cree + i, origine };
      j.aVerifier = ['titre', 'type', 'emetteur', 'date', 'expiration', 'lien', 'reference'].filter(c => !estVide(j[c]));
      ecrJ.push(j); if (fiche.typePreuve === 'aucune') fiche.typePreuve = p.type;
    }
    ecrF.push(fiche);
  });
  await ecrire(m => { ecrF.forEach(x => m('formations').put(x)); ecrJ.forEach(x => m('justificatifs').put(x)); });
  Object.assign(importation, { texte: '', json: '', fiches: null });
  await recharger(); navigator.storage?.persist?.().catch(() => {});
  location.replace(ecrF.length === 1 ? '#/formation/' + ecrF[0].id : '#/assistant');
  annoncer(resume.join(', ') + '. À vérifier.');
}

/* ---------- Proposé ou vérifié ---------- */
const aVerifier = x => (x.aVerifier?.length || 0) + (x.competencesProposees?.length || 0) > 0;
const fichesAVerifier = () => [...vraies(), ...etat.justificatifs].filter(aVerifier);
const marqueVerif = brut('<span class="a-verifier">À vérifier</span>');
function blocVerification(x) {
  if (!aVerifier(x)) return x.origine ? html`<p class="petit doux aussi">Informations reçues le ${dateFr(x.origine.le)} (${x.origine.source}), puis vérifiées par toi.</p>` : '';
  const champs = x.aVerifier || [], comp = x.competencesProposees || [];
  return html`<section class="bloc verif"><h2>${icone('alerte')}Proposé, à vérifier</h2><p class="doux">Reçu le ${dateFr(x.origine?.le || aujourdhui())} (${x.origine?.source || 'import'}). Compare avec la page officielle ou ton document.</p>
    ${champs.length > 0 && html`<ul class="verifs">${champs.map(c => html`<li><span><span class="petit doux">${NOMS_CHAMPS[c]}</span><br>${valeurChamp(c, x[c]) || 'Vide'}</span><button type="button" class="bouton" data-action="verifier-champ" data-id="${x.id}" value="${c}" aria-label="${NOMS_CHAMPS[c]} : c'est juste">${icone('ok')}Juste</button></li>`)}</ul>`}
    ${comp.length > 0 && html`<fieldset class="diff"><legend>Compétences proposées</legend><p class="aide">Coche seulement ce que tu sais vraiment faire. Le reste sera retiré.</p>${comp.map(c => html`<label class="case"><input type="checkbox" data-comp value="${c}"><span>${c}</span></label>`)}<button type="button" class="bouton" data-action="garder-competences" data-id="${x.id}">Enregistrer mon choix</button></fieldset>`}
    <div class="actions">${champs.length > 1 && html`<button type="button" class="bouton" data-action="verifier-tout" data-id="${x.id}">${icone('ok')}Tout est juste</button>`}<a class="bouton" href="#/${x.nom ? 'formation' : 'justificatif'}/${x.id}/modifier">${icone('crayon')}Corriger</a></div></section>`;
}
async function enregistrerVerif(id, change) {
  const f = trouverF(id), x = f || trouverJ(id);
  await ecrire(m => m(f ? 'formations' : 'justificatifs').put({ ...x, ...change(x) }));
  await recharger(); const y = scrollY; afficher(false); scrollTo(0, y);
}
/* Dans le formulaire : un champ corrigé à la main devient vérifié, les autres gardent leur état. */
const resteAVerifier = (ancien, nouveau) => (ancien?.aVerifier || []).filter(c => ancien[c] === nouveau[c]);

/* ---------- Assistant ---------- */
const TACHES = {
  nouvelle: { nom: 'Préparer une nouvelle fiche', aide: 'Tu donnes un nom ou un lien, ChatGPT remplit la fiche.', icone: 'plus', saisie: 'Nom, lien ou informations sur la formation' },
  convertir: { nom: 'Convertir un texte en fiche', aide: 'Un e-mail, une page web, une liste de formations…', icone: 'fichier', saisie: 'Colle le texte à convertir' },
  corriger: { nom: 'Corriger ou compléter une fiche', aide: 'ChatGPT relit une de tes fiches.', icone: 'crayon', fiche: 1, saisie: 'Ce qui est faux ou manque (facultatif)' },
  classer: { nom: 'Classer et trouver les compétences', aide: 'Un domaine et des compétences à confirmer.', icone: 'filtre', fiche: 1 },
  cv: { nom: 'Préparer une description pour mon CV', aide: 'Deux phrases, sans rien inventer.', icone: 'cv', fiche: 1, saisie: 'Ce que tu y as vraiment fait (facultatif)' }
};
const assistant = { tache: '', fiche: '', note: '' };
function demandeChatGPT() {
  const a = assistant, t = TACHES[a.tache], f = t.fiche && trouverF(a.fiche), note = a.note.trim();
  if (t.fiche && !f) return '';
  if (!t.fiche && !note) return '';
  const but = {
    nouvelle: "Prépare une fiche pour la formation décrite plus bas. Si tu peux consulter la page officielle, sers-t'en ; sinon, n'écris que ce dont tu es sûr.",
    convertir: 'Transforme le texte plus bas en fiche. S\'il parle de plusieurs formations, fais une fiche pour chacune.',
    corriger: "Relis la fiche plus bas : corrige les erreurs et complète les champs vides seulement si tu es sûr de l'information. Garde id_dexcert.",
    classer: "Pour la fiche plus bas, propose le domaine qui convient et 3 à 6 compétences que cette formation enseigne d'après son contenu connu. Garde id_dexcert et ne change aucun autre champ.",
    cv: "Pour la fiche plus bas, écris dans description_cv une description pour un CV : 2 phrases au plus, sobres, sans exagérer et sans dire qu'un diplôme, un certificat ou un badge est obtenu si preuve_obtenue vaut false. Garde id_dexcert et ne change aucun autre champ."
  }[a.tache];
  const modele = { source: 'ChatGPT', id_dexcert: '', type: 'badge', titre: '', createur: '', organisme_formation: '', organisme_emetteur: '', domaine: 'Intelligence artificielle', date_debut: '', date_fin: '', date_obtention: '', date_expiration: '', duree_heures: null, langue: '', prix_euros: null, statut: 'a_faire', quiz_reussi: false, url_formation: '', url_verification: '', competences_proposees: [], description: '', description_cv: '', preuve_obtenue: false };
  return `${but}

Réponds uniquement avec un tableau JSON dans un bloc de code, une entrée par formation, avec exactement ces champs :
${JSON.stringify([modele], null, 2)}

Règles :
- N'invente rien. Information inconnue ou incertaine : "" (ou null pour un nombre).
- type : badge, certificat, attestation, diplome, pro ou aucun. C'est le justificatif prévu par la formation, même s'il n'est pas obtenu.
- domaine : ${Object.values(DOMAINES).join(', ')}.
- statut : a_faire, en_cours, suivie, terminee ou abandonnee. Mets a_faire si je n'ai rien précisé.
- preuve_obtenue : true seulement si j'ai écrit clairement que je l'ai obtenue. Sinon false.
- Dates au format AAAA-MM-JJ.
${f ? `\nMa fiche :\n${JSON.stringify(versEchange(f), null, 2)}\n` : ''}${note ? `\n${f ? 'Mes précisions' : a.tache === 'convertir' ? 'Le texte' : 'La formation'} :\n${note}\n` : ''}`;
}
const MANQUANTS = { createur: 'créateur', emetteur: 'organisme émetteur', debut: 'début', fin: 'fin', duree: 'durée', langue: 'langue', prix: 'prix', url: 'page officielle', description: 'description' };
const champsManquants = f => Object.keys(MANQUANTS).filter(c => (c !== 'fin' || ['suivie', 'terminee'].includes(f.statut)) && (c !== 'debut' || f.statut !== 'afaire') && estVide(f[c]));
function pageAssistant(tache, id) {
  const a = assistant;
  if (Object.hasOwn(TACHES, tache)) { if (tache !== a.tache) a.note = ''; a.tache = tache; if (id) a.fiche = id; } else a.tache = '';
  const verif = fichesAVerifier(), fs = vraies(), incompletes = fs.map(f => [f, champsManquants(f)]).filter(x => x[1].length).sort((x, y) => y[1].length - x[1].length);
  if (a.fiche && !fs.some(f => f.id === a.fiche)) a.fiche = '';
  const t = TACHES[a.tache];
  if (t) return html`<a class="retour" href="#/assistant">${icone('retour')}Assistant</a><h1 tabindex="-1">${t.nom}</h1>
  <ol class="etapes">
    <li><h2>Donne les informations</h2>
      ${t.fiche && (fs.length ? html`<div class="champ"><label for="as-fiche">Quelle fiche ?</label><select id="as-fiche" data-assistant="fiche">${options(Object.fromEntries(fs.map(f => [f.id, f.nom])), a.fiche, 'Choisir…')}</select></div>` : html`<p class="doux">Aucune formation enregistrée. <a href="#/formation/nouvelle">Ajoutes-en une</a> d'abord.</p>`)}
      ${t.saisie && html`<div class="champ"><label for="as-note">${t.saisie}</label><textarea id="as-note" data-assistant="note" maxlength="20000">${a.note}</textarea></div>`}</li>
    <li><h2>Copie la demande, colle-la dans ChatGPT</h2><div id="as-demande">${blocDemande()}</div></li>
    <li><h2>Rapporte la réponse</h2><p class="doux">Dans ChatGPT, copie sa réponse, puis reviens ici.</p><div class="actions"><a class="bouton" href="#/importer">${icone('importer')}Coller la réponse</a></div></li>
  </ol>`;
  const donnees = fs.length || etat.justificatifs.length;
  return html`<h1 tabindex="-1">Assistant DexCert</h1>
  <p class="doux">Fais préparer tes fiches par ChatGPT. L'échange se fait par copier-coller : DexCert n'est pas connecté à ChatGPT et n'envoie rien tout seul.</p>
  <div class="actions"><a class="bouton fort large-bouton" href="#/importer">${icone('importer')}Importer une fiche</a></div>
  <section class="bloc"><h2>Demander à ChatGPT</h2><ul class="taches">${Object.entries(TACHES).map(([k, x]) => html`<li><a class="carte simple" href="#/assistant/${k}"><span class="rond">${icone(x.icone)}</span><div><h3>${x.nom}</h3><p>${x.aide}</p></div></a></li>`)}</ul></section>
  ${verif.length > 0 && html`<section class="bloc"><h2>À vérifier</h2><p class="doux">Proposé par une IA ou un texte collé, pas encore confirmé par toi.</p><ul class="liste">${verif.map(x => x.nom ? carteFormation(x) : carteJustificatif(x))}</ul></section>`}
  <section class="bloc"><h2>Champs manquants</h2>${incompletes.length ? html`<ul class="manques">${incompletes.slice(0, 8).map(([f, m]) => html`<li><a href="#/formation/${f.id}/modifier">${f.nom}</a><br><span class="petit doux">${m.map(c => MANQUANTS[c]).join(', ')}</span></li>`)}</ul>${incompletes.length > 8 && html`<p class="petit doux">Et ${incompletes.length - 8} autres.</p>`}` : html`<p class="doux">${fs.length ? 'Toutes tes formations sont complètes.' : 'Aucune formation enregistrée pour le moment.'}</p>`}</section>
  <section class="bloc"><h2>Mes fiches au format JSON</h2>${donnees ? html`<p class="doux">Textes seulement, sans les documents. Pour tout garder, utilise la sauvegarde des réglages.</p>
    <div class="champ espace"><label for="as-copie">Fiche à copier</label><select id="as-copie">${options({ ...Object.fromEntries(fs.map(f => [f.id, f.nom])) }, null, 'Toutes')}</select></div>
    <div class="actions"><button type="button" class="bouton" data-action="copier-json">${icone('copier')}Copier au format JSON</button><button type="button" class="bouton" data-action="exporter-fiches">${icone('telecharger')}Exporter toutes mes formations</button></div>` : html`<p class="doux">Rien à exporter pour le moment.</p>`}</section>`;
}
function blocDemande() {
  const d = demandeChatGPT();
  if (!d) return html`<p class="doux">La demande apparaît ici dès que l'étape 1 est remplie.</p>`;
  return html`<details class="chiffres"><summary>Voir ce qui sera copié</summary><textarea class="demande" readonly aria-label="Demande pour ChatGPT">${d}</textarea></details>
    <p class="petit doux">${assistant.fiche && TACHES[assistant.tache].fiche ? "Ta fiche est incluse, sans ses documents, ni son numéro de référence, ni son lien de vérification. " : ''}Ce texte ira chez OpenAI quand tu l'enverras.</p>
    <div class="actions"><button type="button" class="bouton fort" data-action="copier-demande">${icone('copier')}Copier la demande</button><a class="bouton" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">${icone('externe')}Ouvrir ChatGPT</a></div>`;
}
async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); return; } catch { /* autre méthode */ }
  const z = Object.assign(document.createElement('textarea'), { value: texte }); z.className = 'cache';
  document.body.append(z); z.select(); const ok = document.execCommand('copy'); z.remove();
  if (!ok) throw refus('Le navigateur refuse la copie. Ouvre le texte, sélectionne-le et copie-le à la main.');
}

Object.assign(actions, {
  'import-zone'(b) { importation.zone = b.value; importation.fiches = null; afficher(false); },
  async 'import-coller'() {
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch { $('#zone-collage').focus(); annoncer('Appuie longuement dans la zone, puis choisis « Coller ».'); return; }
    if (!t.trim()) { annoncer('Le presse-papiers est vide.'); return; }
    importation[importation.zone] = t; importation.fiches = null; afficher(false); annoncer('Collé. Touche « Analyser les informations ».');
  },
  'import-fichier'() { $('#fichier-fiches').click(); },
  'import-analyser'() { importation.fiches = null; analyser(); afficher(false); const h = $('#titre-apercu'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); },
  async 'import-annuler'() { if (!await confirmer('Abandonner cet import ?', 'Les fiches détectées ne seront pas ajoutées.', 'Abandonner')) return; Object.assign(importation, { texte: '', json: '', fiches: null }); afficher(); },
  'import-ajouter': () => ajouterImport(),
  async 'copier-demande'() { await copier(demandeChatGPT()); annoncer('Demande copiée. Colle-la dans ChatGPT.'); },
  async 'copier-json'(b) {
    const id = b.dataset.id ?? $('#as-copie').value, f = id && trouverF(id);
    await copier(JSON.stringify(f ? versEchange(f, true) : toutEchange(), null, 2)); annoncer(f ? 'Fiche copiée au format JSON' : 'Toutes les fiches sont copiées au format JSON');
  },
  async 'exporter-fiches'() {
    const e = toutEchange();
    if (await demander('Exporter toutes mes formations ?', html`<p>${pluriel(e.fiches.length, 'fiche')} dans un fichier JSON lisible par DexCert et ChatGPT. Il contient tes numéros de référence et liens de vérification, mais pas les documents.</p>`, [['', 'Annuler'], ['oui', 'Exporter', 'fort']]) !== 'oui') return;
    telecharger(new Blob([JSON.stringify(e, null, 2)], { type: 'application/json' }), `dexcert-formations-${aujourdhui()}.json`); annoncer('Formations exportées');
  },
  async 'verifier-champ'(b) { await enregistrerVerif(b.dataset.id, x => ({ aVerifier: x.aVerifier.filter(c => c !== b.value) })); },
  async 'verifier-tout'(b) {
    const x = trouverF(b.dataset.id) || trouverJ(b.dataset.id);
    if (await demander('Tout est juste ?', html`<p>Tu confirmes avoir vérifié toi-même ${pluriel(x.aVerifier.length, 'information')}. Les compétences proposées restent à choisir une par une.</p>`, [['', 'Annuler'], ['oui', 'Oui, tout est juste', 'fort']]) !== 'oui') return;
    await enregistrerVerif(x.id, () => ({ aVerifier: [] })); annoncer('Informations vérifiées');
  },
  async 'garder-competences'(b) {
    const pris = [...document.querySelectorAll('[data-comp]:checked')].map(c => c.value);
    if (!pris.length && !await confirmer('Ne garder aucune compétence ?', 'Toutes les compétences proposées seront retirées de la fiche.', 'Tout retirer')) return;
    await enregistrerVerif(b.dataset.id, x => ({ competences: [...new Set([...x.competences, ...pris])], competencesProposees: [] })); annoncer(pris.length ? pluriel(pris.length, 'compétence ajoutée', 'compétences ajoutées') : 'Compétences retirées');
  }
});
document.addEventListener('input', e => {
  const c = e.target, d = c.dataset, L = importation.fiches;
  if ('collage' in d) importation[importation.zone] = c.value;
  if (d.assistant) { assistant[d.assistant] = c.value; $('#as-demande').innerHTML = blocDemande(); }
  if (d.imp) { const f = L[d.imp]; f.v[d.champ] = c.value; if (!f.touches.includes(d.champ)) f.touches.push(d.champ); }
  if (d.impDate) L[d.impDate].preuve.date = c.value;
});
document.addEventListener('change', e => {
  const c = e.target, d = c.dataset, L = importation.fiches;
  if (d.impMode) { L[d.impMode].mode = c.value; redessinerFiche(+d.impMode); }
  if (d.impPreuve) { L[d.impPreuve].preuve.confirme = c.checked; redessinerFiche(+d.impPreuve); }
  if (d.impDiff) { const f = L[d.impDiff]; f.choix = c.checked ? [...f.choix, c.value] : f.choix.filter(x => x !== c.value); }
  if (c.id === 'fichier-fiches' && c.files[0]) {
    const f = c.files[0]; c.value = '';
    executer(async () => { if (f.size > 2 * Mo) throw refus('Ce fichier est trop lourd pour des fiches.'); recevoir(await f.text()); analyser(); afficher(false); $('#titre-apercu').scrollIntoView(); });
  }
});
function recevoir(t) { importation.zone = /[{[]\s*[{"“]/.test(t) ? 'json' : 'texte'; importation[importation.zone] = t; importation.fiches = null; }
/* Texte envoyé par le menu « Partager » d'Android : le service worker l'a posé dans un cache local. */
async function lirePartage() {
  if (!('caches' in window)) return;
  const c = await caches.open('dexcert-partage'), r = await c.match('partage');
  const t = r && (await r.text()).trim(); await c.delete('partage');
  history.replaceState(null, '', '#/importer'); hashActuel = '#/importer';
  if (!t) { annoncer('Aucun texte reçu.'); return; }
  recevoir(t.slice(0, 500000)); afficher(false);
  await executer(async () => { analyser(); afficher(false); $('#titre-apercu').scrollIntoView(); });
}
