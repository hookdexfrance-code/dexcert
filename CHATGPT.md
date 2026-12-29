# DexCert et ChatGPT

DexCert n'est pas connecté en direct à ChatGPT. L'échange se fait par copier-coller (ou par le menu « Partager » d'Android) : c'est gratuit, sans serveur et sans clé.

## Mode d'emploi
1. Dans DexCert : Assistant DexCert, choisis une tâche, « Copier la demande ».
2. Dans ChatGPT : colle, envoie, puis copie la réponse.
3. Dans DexCert : « Importer depuis ChatGPT », colle, « Analyser », contrôle, « Ajouter à DexCert ».
4. Sur la fiche : confirme ce qui est juste. Avant cela, rien de proposé n'entre dans le CV.

## Format JSON
Un objet, un tableau d'objets, ou `{ "format": "dexcert-fiches", "version": 1, "fiches": [ … ] }`.

```json
{
  "source": "ChatGPT",
  "type": "badge",
  "titre": "Generative AI Fundamentals",
  "createur": "",
  "organisme_formation": "Google Cloud",
  "organisme_emetteur": "Google Cloud",
  "domaine": "Intelligence artificielle",
  "date_debut": "",
  "date_fin": "",
  "date_obtention": "",
  "date_expiration": "",
  "duree_heures": 2,
  "langue": "Français",
  "prix_euros": null,
  "statut": "a_faire",
  "quiz_reussi": false,
  "url_formation": "https://www.skills.google/",
  "url_verification": "",
  "numero_reference": "",
  "competences_proposees": [],
  "description": "Formation sur les fondamentaux de l'intelligence artificielle générative.",
  "description_cv": "",
  "preuve_obtenue": false
}
```

- `titre`, `organisme_formation`, `domaine` et `statut` sont obligatoires ; s'ils manquent, DexCert les demande.
- `type` : badge, certificat, attestation, diplome, pro, aucun. C'est le justificatif visé.
- `statut` : a_faire, en_cours, suivie, terminee, abandonnee.
- `preuve_obtenue: true` ne suffit pas : la personne doit aussi cocher « J'ai réellement obtenu ce justificatif » et donner la date.
- `id_dexcert` (facultatif) : désigne une fiche existante à compléter, champ par champ, après confirmation.

## Étude d'une connexion directe (non activée), décembre 2026
| Voie | Ce qu'il faut | Conclusion |
|---|---|---|
| Copier-coller, partage Android | Rien | Retenu |
| GPT personnalisé avec actions | Un serveur. OpenAI ne permet plus d'en créer avec un compte personnel et prévoit de les retirer | Écarté |
| Connecteur MCP dans ChatGPT | Un serveur en ligne, un compte ChatGPT compatible (les pages consultées se contredisent selon les offres payantes ; l'offre gratuite n'est pas listée) | Possible plus tard |
| API OpenAI | Un serveur qui garde la clé, et un paiement à l'usage | Possible plus tard |

Les données de DexCert sont dans le téléphone : un serveur ne peut pas y écrire directement. Il faudrait une boîte de réception en ligne, avec un compte, que DexCert viendrait lire ; chaque fiche passerait ensuite par le même contrôle avant enregistrement. Cela mettrait des données personnelles hors de l'appareil : à ne faire qu'avec un accord clair.

Une clé d'API ne doit jamais être placée dans ce dépôt ni dans le JavaScript : tout y est public.
