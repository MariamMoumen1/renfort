'use client';

// PAGE Missions (ET-04 / ET-05) : publier, annuler, consulter les candidatures.
import { VueMissions } from '../../../../components/missions/VueMissions';

export default function PageMissions() {
  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Missions</h1>
      <VueMissions avecFormulaire />
    </div>
  );
}