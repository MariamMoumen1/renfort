# ADR 0004 : Hébergement cible

- **Statut** : accepté (cible, non déployé à ce jour)
- **Date** : novembre 2026

## Contexte
Les données personnelles (identité, téléphone, ville, disponibilités des extras) doivent être hébergées dans l'**Union européenne**. L'énoncé demande de justifier l'hébergement cible, sans imposer un déploiement.

## Décision
- **Fournisseur européen** (Scaleway ou OVHcloud), région **France (Paris)**.
- **PostgreSQL managé** avec sauvegardes automatiques chiffrées.
- **API NestJS** dans un **conteneur Docker** derrière HTTPS, secrets (`JWT_SECRET`, `HASH_PEPPER`, identifiants SMTP) injectés par variables d'environnement.
- **Web Next.js** en conteneur, ou sur un hébergeur Node dans l'UE.
- **Emails transactionnels** : fournisseur SMTP européen (Mailpit uniquement en local).
- **Mobile** : builds EAS (Expo) distribués via les stores ; l'API est le seul point d'accès aux données.
- Photos de profil : stockées par l'API sur disque (volume persistant) en l'état ; stockage objet européen à prévoir.

## Alternatives écartées
- **Hébergeurs hors UE** : complique la conformité RGPD (transferts hors UE).
- **Serverless (fonctions)** : peu adapté à la connexion persistante à PostgreSQL et à un futur flux SSE.

## Conséquences
- (+) Données dans l'UE, un environnement identique du poste de dev (Docker) à la production.
- (−) Aucun déploiement ni CI réalisés à ce stade : à planifier.
