'use client';

// PAGE Import CSV (AD-02, maquette E) : résumé du dernier import + anomalies + rapport à télécharger.
// L'import se lance en ligne de commande (npm run import) ; cette page affiche son rapport.
import { Bouton, Info } from '../../../../components/ui';
import { useApi } from '../../../../lib/use-api';
import { chargerRapportImport } from '../../../../services/admin-backoffice.service';
import type { RapportImport, SectionRapport } from '../../../../services/admin-backoffice.service';

const TITRES: Record<string, string> = {
  rejetees: 'Rejetées (mises en quarantaine)',
  doublons: 'Doublons ignorés',
  corrigees: 'Corrigées automatiquement',
  avertissements: 'Avertissements (importées avec un champ vidé)',
};

function telechargerRapport(r: RapportImport) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = 'import-report.json';
  lien.click();
  URL.revokeObjectURL(url);
}

function Section({ s }: { s: SectionRapport }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-surface p-4">
      <h2 className="font-semibold">{s.fichier}</h2>
      <p className="text-sm">
        {s.lignes} lignes · <b>{s.importees} importées</b> · {s.doublons} doublons · {s.rejetees} rejetées
        {s.corrigees !== undefined && ` · ${s.corrigees} corrigées`} · {s.avertissements} avertissements
      </p>
      {Object.entries(s.detail).map(([cle, lignes]) =>
        lignes.length === 0 ? null : (
          <details key={cle}>
            <summary className="cursor-pointer text-sm font-medium">
              {TITRES[cle] ?? cle} ({lignes.length})
            </summary>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-2">Ligne</th>
                  <th className="p-2">Clé</th>
                  <th className="p-2">Problème</th>
                  <th className="p-2">Traitement</th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l, i) => (
                  <tr key={`${l.ligne}-${i}`} className="border-b border-border last:border-0">
                    <td className="p-2">{l.ligne}</td>
                    <td className="p-2 font-mono text-xs">{l.cle}</td>
                    <td className="p-2">{l.probleme}</td>
                    <td className="p-2">{l.traitement}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ),
      )}
    </section>
  );
}

export default function PageImport() {
  const { donnees: rapport, erreur, chargement } = useApi(chargerRapportImport);

  if (erreur) return <Info>{erreur}</Info>;
  if (chargement || !rapport) return <p className="text-muted">Chargement…</p>;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary">Import CSV</h1>
          <p className="text-sm text-muted">Dernier import : {new Date(rapport.date).toLocaleString('fr-FR')}</p>
        </div>
        <Bouton secondaire onClick={() => telechargerRapport(rapport)}>Télécharger le rapport</Bouton>
      </div>

      {rapport.simulation && (
        <Info>Ce rapport vient d&apos;une simulation (--dry-run) : rien n&apos;a été écrit en base. Lancez npm run import.</Info>
      )}

      <Section s={rapport.etablissements} />
      <Section s={rapport.demandes} />
    </div>
  );
}