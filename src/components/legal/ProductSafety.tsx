import { LEGAL } from '@/lib/legal';

// Informations de sécurité exigées pour la vente en ligne par le règlement (UE) 2023/988 (GPSR, art. 19) :
// identité du fabricant / responsable, identification du produit, avertissements de sécurité.
// Les avertissements reprennent les consignes de la norme EN 15494 (étiquetage de sécurité des bougies).
// ⚠️ Pour les bougies parfumées, vérifier avec le fournisseur des parfums si l'étiquetage CLP
// (pictogrammes, mentions EUH208…) s'applique, et le reporter dans le champ « Composition » du produit.

const WARNINGS = [
  'Ne jamais laisser une bougie allumée sans surveillance.',
  'Toujours garder les bougies hors de portée des enfants et des animaux domestiques.',
  'Ne jamais brûler une bougie à proximité d’un objet susceptible de prendre feu (rideaux, étagères, papier…).',
  'Poser la bougie sur un support stable et résistant à la chaleur, à l’abri des courants d’air.',
  'Laisser au moins 10 cm entre deux bougies allumées. Ne pas déplacer une bougie allumée.',
  'Recouper la mèche à environ 5 mm avant chaque utilisation ; éteindre si la flamme fume ou devient trop haute.',
  'Cesser l’utilisation lorsqu’il reste environ 1 cm de cire au fond du contenant.',
];

export default function ProductSafety({ productName, productId }: { productName: string; productId: string }) {
  return (
    <details className="group rounded-3xl bg-white/60 px-6 open:bg-white/85 transition-colors">
      <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-sm font-medium">
        Sécurité &amp; informations produit
        <span className="grid h-7 w-7 place-items-center rounded-full bg-black/5 transition-transform duration-300 group-open:rotate-180">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </summary>
      <div className="pb-6 text-sm text-neutral-600 leading-relaxed space-y-3">
        <ul className="list-disc pl-5 space-y-1">
          {WARNINGS.map(w => <li key={w}>{w}</li>)}
        </ul>
        <p className="text-xs text-neutral-500">
          Produit : {productName} — Réf. {productId.slice(-8).toUpperCase()}<br />
          Fabricant : {LEGAL.manufacturer.name}, {LEGAL.manufacturer.address} — {LEGAL.manufacturer.contact}
        </p>
      </div>
    </details>
  );
}
