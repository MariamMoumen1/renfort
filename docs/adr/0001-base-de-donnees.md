# ADR 0001 : Base de données — PostgreSQL + Prisma

- **Statut** : accepté
- **Date** : novembre 2026

## Contexte
RENFORT manipule des données fortement relationnelles : établissements, services, utilisateurs, missions, candidatures, disponibilités. Plusieurs règles métier exigent de l'intégrité (une candidature unique par extra et par mission, un seul établissement par SIRET) et des opérations atomiques (confirmer une candidature et passer la mission en « pourvue »).

## Décision
- Base **PostgreSQL** (lancée avec Docker en local).
- Accès par **Prisma** (ORM typé) avec **migrations versionnées** dans `apps/api/prisma/migrations`.
- Contraintes déclarées dans le schéma : unicités (`siret`, `email`, `[missionId, extraId]`, `[etablissementId, nom]`), index sur les requêtes fréquentes (`[etablissementId, statut]` et `startAt` sur les missions), énumérations pour les statuts, `Decimal(6,2)` pour les taux horaires.
- Les changements de statut multi-tables passent par `prisma.$transaction`.

## Alternatives écartées
- **NoSQL (MongoDB, Firestore)** : peu adapté aux jointures et aux contraintes d'unicité croisées dont le métier a besoin.
- **BaaS** : l'énoncé impose une API unique sans accès direct client → base, avec les autorisations côté serveur.

## Conséquences
- (+) Intégrité garantie par la base, schéma lisible, requêtes typées de bout en bout.
- (+) Migrations rejouables sur tout environnement.
- (−) Les contrôles de concurrence fins (deux confirmations simultanées) ne sont pas encore verrouillés : voir « Limites » dans `ARCHITECTURE.md`.
