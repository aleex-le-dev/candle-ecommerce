'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';

type State = 'ok' | 'todo' | 'warn' | 'error';
interface Check { id: string; label: string; state: State; detail: string }
interface Report { checkedAt: string; groups: { title: string; checks: Check[] }[] }

const BADGE: Record<State, { label: string; cls: string }> = {
  ok:    { label: 'OK',        cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
  warn:  { label: 'À vérifier', cls: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
  todo:  { label: 'À faire',   cls: 'text-sky-400 bg-sky-400/10 border-sky-400/20' },
  error: { label: 'Erreur',    cls: 'text-red-400 bg-red-400/10 border-red-400/20' },
};

// Variables d'environnement à définir dans Plesk > Node.js (jamais dans le code)
const ENV_VARS: { name: string; desc: string }[] = [
  { name: 'STRIPE_SECRET_KEY', desc: 'Stripe > Développeurs > Clés API (sk_test_… pour tester, sk_live_… en production)' },
  { name: 'STRIPE_WEBHOOK_SECRET', desc: 'Stripe > Développeurs > Webhooks > votre webhook > Clé de signature (whsec_…)' },
  { name: 'SMTP_HOST', desc: 'smtp.gmail.com (ou le serveur de votre messagerie)' },
  { name: 'SMTP_PORT', desc: '587' },
  { name: 'SMTP_USER', desc: 'Adresse qui envoie les emails du site' },
  { name: 'SMTP_PASS', desc: 'Gmail : mot de passe d’application (Compte Google > Sécurité > Mots de passe des applications)' },
  { name: 'CONTACT_INBOX', desc: 'Facultatif : boîte qui reçoit le formulaire de contact (sinon SMTP_USER)' },
  { name: 'GROQ_MODEL', desc: 'Facultatif : force un modèle Groq précis pour le chatbot' },
];

export default function AdminConfiguration() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [origin, setOrigin] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/config', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Erreur');
      setReport(data);
    } catch {
      setError('Impossible de lancer le diagnostic.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Lancement au chargement (setState hors du corps synchrone de l'effet)
    const t = setTimeout(() => { setOrigin(window.location.origin); load(); }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const copy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(text); setTimeout(() => setCopied(''), 1500); });
  };

  const webhookUrl = `${origin}/api/stripe/webhook`;
  const all = report?.groups.flatMap(g => g.checks) ?? [];
  const done = all.filter(c => c.state === 'ok').length;

  return (
    <div className="min-h-screen bg-[var(--adm-bg)] font-sans">
      <div className="flex h-screen overflow-hidden">
        <AdminSidebar />

        <main className="flex-1 overflow-y-auto p-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-[var(--adm-text)]">Configuration</h1>
              <p className="text-[var(--adm-text-30)] text-sm mt-1">
                État des services de la boutique. Les clés se règlent dans Plesk &gt; Node.js &gt; Variables d&apos;environnement, puis « Redémarrer l&apos;application ».
              </p>
            </div>
            <button
              onClick={load}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[var(--adm-cta-bg)] text-[var(--adm-cta-text)] text-sm font-medium hover:bg-[var(--adm-cta-hover)] transition-colors disabled:opacity-50"
            >
              {loading ? 'Vérification…' : 'Relancer la vérification'}
            </button>
          </div>

          {error && <p className="mb-6 text-sm text-red-400">{error}</p>}

          {report && (
            <p className="mb-6 text-sm text-[var(--adm-text-40)]">
              {done} / {all.length} services prêts — vérifié à {new Date(report.checkedAt).toLocaleTimeString('fr-FR')}
            </p>
          )}

          <div className="grid gap-6 xl:grid-cols-2">
            {(report?.groups ?? []).map(group => (
              <section key={group.title} className="bg-[var(--adm-card)] border border-[var(--adm-border)] rounded-2xl p-6">
                <h2 className="text-sm font-medium text-[var(--adm-text)] mb-4">{group.title}</h2>
                <ul className="space-y-4">
                  {group.checks.map(c => (
                    <li key={c.id} className="flex gap-4">
                      <span className={`shrink-0 h-fit mt-0.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${BADGE[c.state].cls}`}>
                        {BADGE[c.state].label}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-[var(--adm-text)]">{c.label}</p>
                        <p className="text-xs text-[var(--adm-text-40)] mt-0.5 leading-relaxed break-words">{c.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {loading && !report && (
              <div className="flex items-center justify-center py-24 xl:col-span-2">
                <div className="w-6 h-6 border-2 border-[var(--adm-spinner-ring)] border-t-[var(--adm-spinner-top)] rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Guide Stripe + PayPal */}
          <section className="mt-6 bg-[var(--adm-card)] border border-[var(--adm-border)] rounded-2xl p-6">
            <h2 className="text-sm font-medium text-[var(--adm-text)] mb-4">Activer le paiement (carte + PayPal)</h2>
            <ol className="space-y-3 text-sm text-[var(--adm-text-60)] list-decimal pl-5">
              <li>Créer le compte sur <a className="underline" href="https://dashboard.stripe.com" target="_blank" rel="noopener noreferrer">dashboard.stripe.com</a> et renseigner l&apos;entreprise et l&apos;IBAN.</li>
              <li>Stripe &gt; Paramètres &gt; Moyens de paiement : vérifier <strong>Cartes</strong> et activer <strong>PayPal</strong>.</li>
              <li>
                Stripe &gt; Développeurs &gt; Webhooks &gt; Ajouter un endpoint :
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="rounded-lg bg-[var(--adm-surface)] border border-[var(--adm-border-input)] px-3 py-1.5 text-xs text-[var(--adm-text)]">{webhookUrl}</code>
                  <button onClick={() => copy(webhookUrl)} className="text-xs text-[var(--adm-text-40)] hover:text-[var(--adm-text)]">
                    {copied === webhookUrl ? 'Copié ✓' : 'Copier'}
                  </button>
                </div>
                <p className="mt-2">Événements : <code className="text-xs">checkout.session.completed</code>, <code className="text-xs">checkout.session.async_payment_succeeded</code>, <code className="text-xs">charge.refunded</code>.</p>
              </li>
              <li>Copier les clés dans Plesk (tableau ci-dessous), puis redémarrer l&apos;application et relancer la vérification.</li>
              <li>Commencer en mode test (sk_test_…) : carte 4242 4242 4242 4242, date future, CVC quelconque.</li>
            </ol>
          </section>

          {/* Variables */}
          <section className="mt-6 bg-[var(--adm-card)] border border-[var(--adm-border)] rounded-2xl p-6">
            <h2 className="text-sm font-medium text-[var(--adm-text)] mb-4">Variables à définir dans Plesk</h2>
            <div className="divide-y divide-[var(--adm-border)]">
              {ENV_VARS.map(v => (
                <div key={v.name} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                  <button onClick={() => copy(v.name)} className="font-mono text-xs text-[var(--adm-text)] hover:underline w-56 text-left" title="Copier le nom">
                    {copied === v.name ? 'Copié ✓' : v.name}
                  </button>
                  <span className="text-xs text-[var(--adm-text-40)] flex-1 min-w-[16rem]">{v.desc}</span>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
