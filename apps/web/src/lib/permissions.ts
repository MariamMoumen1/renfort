// Les 4 permissions d'un manager, avec leur libellé en français (maquette D).
// Les clés doivent être identiques à celles de l'API (apps/api/src/common/permissions.ts).
export const PERMISSIONS = [
  { cle: 'missions:read', libelle: 'Voir les missions' },
  { cle: 'missions:write', libelle: 'Publier / modifier une mission' },
  { cle: 'candidatures:decide', libelle: 'Décider des candidatures' },
  { cle: 'extras:search', libelle: 'Rechercher des extras' },
] as const;