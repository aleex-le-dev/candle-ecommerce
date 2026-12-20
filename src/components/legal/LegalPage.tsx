import { LEGAL, missingLegalFields } from '@/lib/legal';

/** Gabarit commun des pages légales, avec avertissement tant que des informations obligatoires manquent. */
export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const missing = missingLegalFields();
  return (
    <div className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-serif mb-3 text-neutral-900">{title}</h1>
      <p className="text-xs text-neutral-400 mb-10 border-b pb-4">Dernière mise à jour : {LEGAL.lastUpdate}</p>

      {missing.length > 0 && (
        <div role="alert" className="mb-10 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Informations légales incomplètes.</strong> Les champs suivants doivent être renseignés dans{' '}
          <code>src/lib/legal.ts</code> avant la mise en ligne : {missing.join(', ')}.
        </div>
      )}

      <div className="space-y-8 text-neutral-600 text-sm leading-relaxed [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-neutral-900 [&_h2]:mb-3 [&_h3]:font-medium [&_h3]:text-neutral-800 [&_h3]:mt-4 [&_h3]:mb-2 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:underline [&_a]:underline-offset-2 [&_table]:w-full [&_td]:border [&_td]:border-neutral-200 [&_td]:p-2 [&_th]:border [&_th]:border-neutral-200 [&_th]:p-2 [&_th]:text-left [&_th]:bg-neutral-50">
        {children}
      </div>
    </div>
  );
}
