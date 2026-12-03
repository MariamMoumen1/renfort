# ARCHITECTURE — RENFORT

Plateforme qui met en relation des extras de l'hôtellerie-restauration avec des établissements ayant besoin de renfort. Trois applications partagent **une API unique** : aucun client n'accède directement à la base, toutes les autorisations sont vérifiées côté serveur.

Les décisions structurantes sont détaillées dans [`docs/adr`](docs/adr) et le contrat d'API dans [`docs/openapi.yaml`](docs/openapi.yaml).

## 1. Contexte (C4 niveau 1)

```mermaid
flowchart LR
  extra([Extra<br/>application mobile])
  gerant([Gérant / Manager<br/>plateforme web])
  admin([Équipe RENFORT<br/>back-office web])
  renfort[RENFORT<br/>plateforme de mise en relation]
  mail[(Serveur email<br/>SMTP)]

  extra -->|inscription, profil, dispos, candidatures| renfort
  gerant -->|missions, équipe, candidatures| renfort
  admin -->|demandes d'accès, import, audit| renfort
  renfort -->|codes OTP, invitations| mail
```

## 2. Conteneurs (C4 niveau 2)

```mermaid
flowchart TB
  subgraph clients[Clients]
    mobile["Application mobile<br/>React Native + Expo"]
    web["Plateforme web + back-office<br/>Next.js 16, React 19, Tailwind 4"]
  end
  api["API REST /api/v1<br/>NestJS 12 + TypeScript"]
  db[("PostgreSQL<br/>via Prisma")]
  smtp["SMTP<br/>Nodemailer (Mailpit en local)"]
  files["Photos de profil<br/>apps/api/uploads"]

  mobile -->|HTTPS + JWT| api
  web -->|HTTPS + JWT| api
  api --> db
  api --> smtp
  api --> files
```

| Brique | Rôle | Dossier |
|---|---|---|
| API | Règles métier, authentification, autorisations, audit, import | `apps/api` |
| Web | Espace établissement (gérant, managers) et back-office admin | `apps/web` |
| Mobile | Espace extra : profil, disponibilités, missions, candidatures | `apps/mobile` |
| Base | PostgreSQL, migrations Prisma | `apps/api/prisma` |
| Données du sujet | Référentiels et jeux de test | `data/` |

Organisation de l'API : un module Nest par domaine (`auth`, `extra-auth`, `demandes-acces`, `admin-demandes`, `admin-extras`, `admin-backoffice`, `equipe`, `services-etab`, `missions`, `extras`, `recherche-extras`, `historique`, `scoring`, `audit`, `mail`, `prisma`, `common`). Un `ValidationPipe` global (`whitelist`, `transform`) valide tous les DTO, le préfixe est `/api/v1`, CORS est restreint aux origines de `CORS_ORIGINS`.

## 3. Modèle de données

```mermaid
erDiagram
  EtablissementRef ||--o| Etablissement : "référence (refId unique)"
  Etablissement ||--o{ User : emploie
  Etablissement ||--o{ Service : possède
  Etablissement ||--o{ Mission : publie
  Service ||--o{ Mission : "porte"
  User ||--o{ UserService : "accès par service"
  Service ||--o{ UserService : ""
  User ||--o{ AccessCode : ""
  User ||--o{ OtpCode : ""
  User ||--o{ RefreshToken : ""
  User ||--o{ AuditLog : "agit"
  User ||--o| Extra : "compte extra (userId unique)"
  Extra ||--o{ Disponibilite : déclare
  Extra ||--o{ Candidature : dépose
  Mission ||--o{ Candidature : reçoit
  DemandeAcces }o--o| EtablissementRef : "rapprochée par SIRET"
```

**Énumérations** : `Role` (admin_renfort, gerant, manager, extra), `DemandeStatut`, `MissionStatut` (ouverte, pourvue, annulée, terminée), `CandidatureStatut` (envoyée, vue, shortlist, confirmée, refusée, annulée).

**Clés, unicités et index** (source : `apps/api/prisma/schema.prisma`) :

| Table | Contrainte / index | Raison |
|---|---|---|
| `EtablissementRef` | `siret` unique | un SIRET = un établissement du référentiel, import idempotent |
| `DemandeAcces` | `idFormulaire` unique | pas de doublon à la réimportation |
| `Etablissement` | `refId` unique | un établissement actif par ligne du référentiel |
| `User` | `email` unique ; index `etablissementId` | identité unique, lecture de l'équipe |
| `AccessCode`, `RefreshToken` | `codeHash` / `tokenHash` unique | stockés en empreinte uniquement |
| `OtpCode` | index `[userId, purpose]` | retrouver l'OTP actif |
| `Service` | `[etablissementId, nom]` unique | pas deux services du même nom |
| `Extra` | `email` unique, `userId` unique | un profil par compte |
| `Mission` | index `[etablissementId, statut]`, `startAt` | listes filtrées, recherche par date |
| `Candidature` | `[missionId, extraId]` unique ; index `[missionId, statut]` | une seule candidature par extra et par mission |
| `Disponibilite` | index `extraId` | lecture des créneaux d'un extra |

Le taux horaire est un `Decimal(6,2)` (pas de flottant pour l'argent).

## 4. Diagrammes de séquence

### 4.1 Première connexion du gérant (code d'accès → OTP → mot de passe)

```mermaid
sequenceDiagram
  actor A as Admin RENFORT
  actor G as Gérant
  participant W as Web
  participant API as API
  participant DB as PostgreSQL
  participant M as Email

  A->>API: POST /admin/demandes-acces/{id}/valider
  API->>DB: crée Etablissement + User gérant + AccessCode (empreinte)
  API-->>A: code d'accès en clair (affiché une seule fois)
  A-->>G: transmet le code
  G->>W: code d'accès + email
  W->>API: POST /auth/etablissement/first-login
  API->>DB: vérifie l'empreinte du code (non utilisé, non expiré)
  API->>M: envoie l'OTP à 6 chiffres (10 min, 5 essais)
  W->>API: POST /auth/verify-code (OTP)
  API-->>W: jeton de session de création de mot de passe
  W->>API: POST /auth/etablissement/set-password
  API->>DB: hash Argon2, consomme le code d'accès (usedAt)
  API-->>W: jeton d'accès (15 min) + refresh token (14 jours)
```

### 4.2 Publication d'une mission, candidature et confirmation (RM-01 à RM-04)

```mermaid
sequenceDiagram
  actor Mg as Manager
  actor E as Extra
  participant API as API
  participant DB as PostgreSQL

  Mg->>API: POST /missions
  API->>DB: relit permissions + services du manager
  alt permission missions:write et service autorisé
    API->>API: RM-05 urgente ? RM-06 taux >= plancher ?
    API->>DB: crée la mission (ouverte)
  else hors périmètre
    API-->>Mg: 403 Forbidden
  end

  E->>API: POST /missions/{id}/candidatures
  API->>API: RM-02 poste + rayon + disponibilités couvrent le créneau
  API->>DB: crée la candidature (unique par mission et extra)

  Mg->>API: PATCH /candidatures/{id} (confirmee)
  API->>API: machine à états + RM-03 pas de chevauchement
  API->>DB: transaction : confirme, compte les confirmés
  Note over API,DB: RM-04 : confirmés = nbPostes, donc mission "pourvue"
  API-->>Mg: statut + statut de la mission
  Note over API: le téléphone de l'extra n'est renvoyé qu'une fois confirmé
```

### 4.3 Renouvellement du refresh token avec détection de réutilisation

```mermaid
sequenceDiagram
  participant C as Client (web ou mobile)
  participant API as API
  participant DB as PostgreSQL

  C->>API: requête avec jeton d'accès expiré
  API-->>C: 401
  C->>API: POST /auth/refresh (refresh token)
  API->>DB: cherche l'empreinte du refresh token
  alt jeton valide et non révoqué
    API->>DB: révoque l'ancien, crée le nouveau (rotation)
    API-->>C: nouveau jeton d'accès + nouveau refresh token
    C->>API: rejoue la requête initiale
  else jeton déjà utilisé (revokedAt renseigné)
    API->>DB: révoque toutes les sessions de l'utilisateur
    API-->>C: 401, reconnexion obligatoire
  end
```

## 5. Sécurité

| Sujet | Mise en œuvre |
|---|---|
| Mots de passe | Argon2 |
| Secrets applicatifs | variables d'environnement (`.env` ignoré par Git, `.env.example` versionné) |
| Codes d'accès, OTP, refresh tokens | stockés en empreinte avec `HASH_PEPPER`, jamais en clair |
| Jetons | JWT d'accès 15 min, refresh 14 jours avec rotation et détection de réutilisation |
| 2FA | OTP email à chaque connexion de gérant/manager (10 min, 5 essais) |
| Rate limiting | `@nestjs/throttler` : 60 req/min par défaut, 5 à 10 req/min sur l'authentification |
| Autorisations | rôles + permissions + services, **relus en base à chaque requête** ; l'établissement vient du jeton |
| Validation | `ValidationPipe` global, champs inconnus supprimés (`whitelist`) |
| Audit | table `AuditLog` : connexions, validations, décisions sur les candidatures |
| Upload | photo JPG/PNG/WebP, 4 Mo maximum |
| Mobile | session stockée dans Expo SecureStore |

## 6. RGPD

- **Minimisation** : le téléphone d'un extra n'est transmis à l'établissement qu'après confirmation de la mission (`null` avant).
- **Traçabilité** : journal d'audit consultable par l'admin.
- **Hébergement dans l'UE** : voir [ADR 0004](docs/adr/0004-hebergement.md).
- **Durées de conservation cibles** (à appliquer par une purge planifiée, **non implémentée**) :

| Donnée | Durée proposée |
|---|---|
| OTP et codes d'accès expirés | suppression sous 24 h |
| Refresh tokens révoqués ou expirés | suppression sous 30 jours |
| Journal d'audit | 12 mois |
| Compte extra inactif | 3 ans, puis anonymisation |
| Candidatures et missions terminées | 3 ans, puis anonymisation |

## 7. Hypothèses

- Le modèle de données gère un seul gérant par établissement ; les managers sont rattachés à des services.
- La distance entre un extra et une mission est calculée à vol d'oiseau (Haversine) à partir des villes du référentiel, pas par itinéraire.
- Les horaires sont interprétés en heure de Paris.
- Le score de compatibilité est entraîné sur un historique **simulé** (aucune donnée réelle) : il sert à classer les extras, pas à les écarter.

## 8. Limites connues

- **Concurrence** : la vérification de chevauchement (RM-03) est faite avant la transaction. Deux confirmations simultanées pourraient théoriquement passer. Correctif prévu : niveau d'isolation sérialisable ou verrou de ligne.
- **Temps réel** : non implémenté, rafraîchissement toutes les 30 s côté mobile ([ADR 0003](docs/adr/0003-temps-reel-notifications.md)).
- **RGPD** : pas d'export des données, d'effacement ni de purge planifiée.
- **Jetons web** dans le `localStorage` (exposés à une faille XSS) : migration prévue vers des cookies `HttpOnly`.
- **Tests** : couvrent RM-02, RM-03, RM-04 et le refus 403 d'un manager ; la couverture des autres modules reste à étendre.
- **Pas de CI ni de déploiement** de préproduction.
- **Photos** stockées sur le disque de l'API : un stockage objet européen est à prévoir.
