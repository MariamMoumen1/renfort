# Jeux de données

| Fichier | Contenu | Format |
|---|---|---|
| `etablissements.csv` | Référentiel des établissements (≈120 lignes) — source de vérité pour RM-07 | CSV `;` UTF-8 |
| `demandes_acces.csv` | Export des demandes reçues via le formulaire du site vitrine | CSV `;` UTF-8 |
| `extras_seed.json` | 60 extras de démonstration | JSON |
| `missions_seed.json` | 30 missions de démonstration, rattachées par SIRET | JSON |
| `referentiel_postes.json` | Postes autorisés et taux horaire plancher (RM-06) | JSON |
| `referentiel_villes.json` | Villes couvertes et coordonnées GPS (RM-02) | JSON |

**Toutes les données sont fictives.** Les SIRET sont aléatoires et n'existent pas.

⚠️ Les fichiers contiennent **des anomalies volontaires** (formats, doublons, valeurs hors référentiel, règles métier violées…). Elles ne sont pas listées ici : les détecter, décider d'un traitement (corriger, rejeter, mettre en quarantaine, signaler) et le documenter fait partie de l'évaluation.

Le rapprochement `demandes_acces` ↔ `etablissements` ne se fait pas toujours par SIRET exact : à vous de proposer une stratégie (et ses limites).
