// Les 4 permissions d'un manager (cahier des charges, section "Rôles et permissions")
export const PERMISSIONS = [
  'missions:read',
  'missions:write',
  'candidatures:decide',
  'extras:search',
] as const;

export type Permission = (typeof PERMISSIONS)[number];