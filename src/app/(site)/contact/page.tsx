import { LEGAL, TODO } from '@/lib/legal';
import ContactForm from './ContactForm';

export const metadata = {
  title: 'Contact - Lumière',
  description: 'Contactez l\'équipe Lumière pour toute question sur nos bougies artisanales.',
};

// N'affiche une information que si elle a été renseignée dans src/lib/legal.ts
const filled = (v: string | undefined) => Boolean(v && v !== TODO);

export default function Contact() {
  return (
    <div className="pt-14 md:pt-24 pb-20 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12 md:mb-14">
        <h1 className="text-3xl md:text-4xl font-serif text-neutral-900 mb-4">Contactez-nous</h1>
        <div className="w-12 h-px bg-neutral-300 mx-auto mb-6" />
        <p className="text-neutral-500 text-sm">
          Une question, une demande spéciale ou simplement l&apos;envie de nous dire bonjour ? Nous vous répondons sous 48h.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16">
        {/* Coordonnées : source unique src/lib/legal.ts */}
        <div className="space-y-8">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-neutral-400 mb-3">Email</p>
            <a href={`mailto:${LEGAL.email}`} className="text-neutral-800 text-sm hover:underline underline-offset-4">{LEGAL.email}</a>
          </div>
          {filled(LEGAL.phone) && (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-neutral-400 mb-3">Téléphone</p>
              <a href={`tel:${LEGAL.phone.replace(/\s/g, '')}`} className="text-neutral-800 text-sm hover:underline underline-offset-4">{LEGAL.phone}</a>
            </div>
          )}
          {filled(LEGAL.address) && (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-neutral-400 mb-3">Adresse</p>
              <p className="text-neutral-800 text-sm leading-relaxed">{LEGAL.address}</p>
            </div>
          )}
        </div>

        <ContactForm />
      </div>
    </div>
  );
}
