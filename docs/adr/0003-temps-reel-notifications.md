# ADR 0003 : Temps réel et notifications

- **Statut** : accepté pour le MVP (rafraîchissement périodique) ; SSE prévu ensuite
- **Date** : novembre 2026

## Contexte
L'établissement veut voir arriver les candidatures, l'extra veut suivre le statut de sa candidature. L'énoncé classe le temps réel et les notifications push en bonus (P1/P2) et privilégie un socle P0 solide.

## Décision
- **MVP livré** : l'app mobile **rafraîchit automatiquement** l'écran des candidatures à intervalle régulier. Aucun canal temps réel n'est implémenté.
- **Cible plateforme web** : **Server-Sent Events (SSE)**. Le flux est à sens unique (serveur → navigateur), plus simple qu'un WebSocket, et NestJS le gère nativement avec `@Sse()` et un `Subject` rxjs. L'API publierait un événement à chaque candidature reçue et à chaque changement de statut. Comme `EventSource` ne peut pas envoyer l'en-tête `Authorization`, le client utiliserait `@microsoft/fetch-event-source`.
- **Cible mobile** : **notifications push** (Expo Notifications) à la confirmation ou au refus d'une candidature.

## Alternatives écartées
- **WebSocket** : bidirectionnel, donc plus lourd que nécessaire pour un flux de notifications.
- **Firebase / BaaS temps réel** : contredit la contrainte « une API unique, aucun accès direct client → base ».

## Conséquences
- (+) Aucun état de connexion à gérer côté serveur pour le MVP.
- (−) Latence jusqu'au prochain rafraîchissement et requêtes répétées : acceptable à cette échelle, à remplacer par SSE puis push.
