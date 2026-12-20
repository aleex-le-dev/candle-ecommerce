'use client';

import { useState } from 'react';
import Link from 'next/link';

type Status = { kind: 'idle' | 'sending' | 'sent' } | { kind: 'error'; message: string };

const field =
  'w-full border border-neutral-200 px-4 py-3 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 transition-colors bg-white';
const label = 'block text-[11px] uppercase tracking-widest text-neutral-500 mb-2';

export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ kind: 'error', message: json.error ?? 'Le message n’a pas pu être envoyé. Réessayez plus tard.' });
        return;
      }
      form.reset();
      setStatus({ kind: 'sent' });
    } catch {
      setStatus({ kind: 'error', message: 'Erreur de connexion. Vérifiez votre réseau et réessayez.' });
    }
  };

  if (status.kind === 'sent') {
    return (
      <div className="border border-neutral-200 bg-white p-8 text-center" role="status">
        <p className="font-serif text-2xl text-neutral-900 mb-3">Merci !</p>
        <p className="text-sm text-neutral-600 leading-relaxed">
          Votre message a bien été envoyé. Nous vous répondons sous 48&nbsp;h à l’adresse indiquée.
        </p>
        <button
          type="button"
          onClick={() => setStatus({ kind: 'idle' })}
          className="mt-6 text-xs uppercase tracking-widest text-neutral-500 underline underline-offset-4 hover:text-neutral-900"
        >
          Écrire un autre message
        </button>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate={false}>
      <div>
        <label htmlFor="contact-name" className={label}>Nom</label>
        <input id="contact-name" name="name" type="text" required maxLength={100} autoComplete="name" className={field} placeholder="Votre nom" />
      </div>
      <div>
        <label htmlFor="contact-email" className={label}>Email</label>
        <input id="contact-email" name="email" type="email" required maxLength={200} autoComplete="email" className={field} placeholder="votre@email.com" />
      </div>
      <div>
        <label htmlFor="contact-message" className={label}>Message</label>
        <textarea id="contact-message" name="message" required minLength={10} maxLength={5000} rows={5} className={`${field} resize-none`} placeholder="Votre message..." />
      </div>
      {/* Piège à robots : invisible pour les humains */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="contact-website">Ne pas remplir</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {status.kind === 'error' && (
        <p className="text-sm text-red-600" role="alert">{status.message}</p>
      )}

      <button
        type="submit"
        disabled={status.kind === 'sending'}
        className="w-full bg-neutral-900 text-white py-4 text-sm uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-60"
      >
        {status.kind === 'sending' ? 'Envoi…' : 'Envoyer'}
      </button>
      <p className="text-[11px] leading-relaxed text-neutral-400">
        Vos nom, email et message servent uniquement à vous répondre. Voir notre{' '}
        <Link href="/politique-de-confidentialite" className="underline underline-offset-2 hover:text-neutral-700">politique de confidentialité</Link>.
      </p>
    </form>
  );
}
