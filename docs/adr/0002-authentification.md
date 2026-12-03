# ADR 0002 : Authentification — JWT court + refresh avec rotation, Argon2, OTP email

- **Statut** : accepté
- **Date** : novembre 2026

## Contexte
Quatre rôles (admin RENFORT, gérant, manager, extra), des managers aux droits restreints, une première connexion sécurisée du gérant (code d'accès à usage unique) et une 2FA par email exigée par l'énoncé.

## Décision
- **Mots de passe** : hachés avec **Argon2** (`argon2`).
- **Codes d'accès, OTP et refresh tokens** : jamais stockés en clair. Seule une empreinte (hash avec un secret `HASH_PEPPER`) est enregistrée. Le code d'accès est affiché une seule fois à l'admin.
- **Jetons** : JWT d'accès de **15 min** (`JWT_ACCESS_TTL`, 900 s par défaut) et refresh token de **14 jours** (`JWT_REFRESH_TTL`).
- **Rotation du refresh token** : chaque renouvellement remplace le jeton. La réutilisation d'un ancien jeton révoque toutes les sessions de l'utilisateur.
- **Première connexion du gérant** : code d'accès + email → OTP à 6 chiffres (10 min, 5 essais maximum) → création du mot de passe. Les connexions suivantes : email + mot de passe → OTP (2FA).
- **Rate limiting** : `@nestjs/throttler`, 60 requêtes/min par défaut et 5 à 10 requêtes/min sur les routes d'authentification.
- **Autorisations** : rôles (`@Auth('gerant', 'manager')`) + permissions et services par manager, **relus en base à chaque requête** (une modification du gérant est immédiate). L'établissement vient toujours du jeton, jamais du corps de la requête.

## Alternatives écartées
- **Sessions serveur (cookie + store)** : demandent un store partagé et conviennent moins à une app mobile.
- **Jeton d'accès long sans refresh** : fenêtre d'exploitation trop large en cas de vol.
- **Service d'identité externe (Auth0, Firebase Auth)** : l'énoncé demande de maîtriser le flux code d'accès → OTP → mot de passe.

## Conséquences
- (+) Une fuite de base ne donne ni mots de passe, ni codes, ni jetons exploitables.
- (+) Vol de refresh token détectable.
- (−) Côté web, les jetons sont dans le `localStorage` (exposés en cas de XSS) : migration prévue vers des cookies `HttpOnly`.
