'use client';

import { useState } from 'react';

interface Props {
  mainImage: string;
  gallery: string[];
  name: string;
  category: string;
  featured: boolean;
}

/** Sceau circulaire qui tourne lentement : la signature visuelle de la fiche. */
function Seal({ featured }: { featured: boolean }) {
  // Texte ajusté exactement à la circonférence (textLength) : il ne se chevauche jamais
  const text = featured ? 'Best-seller · Coulée à la main · ' : 'Fait main · Petite série · ';
  return (
    <div className="absolute -right-1 bottom-14 sm:-right-6 sm:bottom-20 z-10 h-24 w-24 sm:h-32 sm:w-32" aria-hidden="true">
      <div className="absolute inset-0 rounded-full bg-[var(--pdp-ink)] shadow-[0_18px_40px_-18px_rgba(42,29,21,0.8)]" />
      <svg viewBox="0 0 120 120" className="pdp-seal absolute inset-0 h-full w-full">
        <defs>
          <path id="pdp-seal-circle" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
        </defs>
        <text fill="#f3d8b0" fontSize="9" style={{ textTransform: 'uppercase' }}>
          <textPath href="#pdp-seal-circle" textLength="274" lengthAdjust="spacing">{text}</textPath>
        </text>
      </svg>
      {/* Flamme au centre */}
      <svg viewBox="0 0 24 24" className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 text-[var(--pdp-amber-soft)]">
        <path fill="currentColor" d="M12 2c.5 3-1.6 4.6-2.9 6.3C7.8 10 7 11.6 7 13.6 7 16.6 9.2 19 12 19s5-2.4 5-5.4c0-2.2-1-3.7-2-5-.3 1.4-1 2.4-2.1 2.9.4-3.2-.2-6.4-.9-9.5z" />
      </svg>
    </div>
  );
}

export default function ProductGallery({ mainImage, gallery, name, category, featured }: Props) {
  const allImages = [mainImage, ...gallery].filter(Boolean);
  const [selected, setSelected] = useState(0);

  return (
    <div className="relative mx-auto w-full max-w-[34rem]">
      {/* Halo de flamme */}
      <div className="pdp-halo" aria-hidden="true" />

      {/* Arche principale */}
      <div className="pdp-arch relative aspect-[4/5] overflow-hidden bg-[var(--pdp-sand)] shadow-[0_40px_80px_-40px_rgba(42,29,21,0.6)] ring-1 ring-white/60">
        {allImages.map((img, i) => (
          <img
            key={img + i}
            src={img}
            alt={i === 0 ? name : `${name}, vue ${i + 1}`}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out ${
              i === selected ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            }`}
            {...(i === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })}
          />
        ))}
        {/* Voile chaud en bas de l'arche */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[rgba(42,29,21,0.35)] to-transparent" />
        <span className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-4 py-1.5 text-[10px] uppercase tracking-[0.3em] text-[var(--pdp-ink)] backdrop-blur">
          {category}
        </span>
      </div>

      <Seal featured={featured} />

      {/* Miniatures en galets */}
      {allImages.length > 1 && (
        <div className="mt-8 flex justify-center gap-3" role="tablist" aria-label="Photos du produit">
          {allImages.map((img, i) => (
            <button
              key={img + i}
              type="button"
              role="tab"
              aria-selected={i === selected}
              aria-label={`Afficher la photo ${i + 1}`}
              onClick={() => setSelected(i)}
              className={`h-16 w-16 overflow-hidden rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pdp-amber)] ${
                i === selected
                  ? 'ring-2 ring-[var(--pdp-amber)] ring-offset-4 ring-offset-[var(--pdp-cream)] scale-105'
                  : 'opacity-60 hover:opacity-100 hover:-translate-y-0.5'
              }`}
            >
              <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
