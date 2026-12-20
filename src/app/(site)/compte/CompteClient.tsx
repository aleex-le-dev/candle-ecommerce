'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getConsent, saveConsent, type CookieConsent } from '@/lib/cookies-consent';
import { formatPrice } from '@/lib/pricing';
const formatOrderNumber = (n: number) => String(n).padStart(7, '0');

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  pending: { label: 'En attente', color: 'text-amber-600 bg-amber-50 border-amber-200' },
  confirmed: { label: 'Confirmée', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  shipped: { label: 'Expédiée', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  delivered: { label: 'Livrée', color: 'text-neutral-700 bg-neutral-100 border-neutral-200' },
  cancelled: { label: 'Annulée', color: 'text-red-500 bg-red-50 border-red-200' },
  refunded:  { label: 'Remboursée', color: 'text-orange-600 bg-orange-50 border-orange-200' },
};

interface Order {
  _id: string;
  orderNumber: number;
  createdAt: string;
  status: string;
  total: number;
  items: { name: string; qty: number; price: number; image?: string }[];
}

interface UserInfo {
  userId: string;
  name: string;
  email: string;
  pendingEmail: string;
  telephone: string;
  adresse: string;
  cp: string;
  ville: string;
  pays: string;
}

type Tab = 'commandes' | 'infos' | 'cookies';

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: 'infos', label: 'Mes infos', icon: '👤' },
  { id: 'commandes', label: 'Mes commandes', icon: '📦' },
  { id: 'cookies', label: 'Cookies', icon: '🍪' },
];

export default function CompteClient({ user, orders }: { user: UserInfo; orders: Order[] }) {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>(
    searchParams.get('tab') === 'commandes' ? 'commandes' : 'infos'
  );
  const nameParts = user.name.split(' ');
  const [form, setForm] = useState({
    prenom: nameParts[0] ?? '',
    nom: nameParts.slice(1).join(' '),
    email: user.email,
    telephone: user.telephone,
    adresse: user.adresse,
    cp: user.cp,
    ville: user.ville,
    pays: user.pays,
  });
  const [sidebarName, setSidebarName] = useState(user.name);
  const [sidebarEmail] = useState(user.email);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const emailParam = searchParams.get('email');
  // Lien de changement d'email expiré ou déjà utilisé
  const [error, setError] = useState(emailParam === 'invalid' ? 'Le lien de confirmation est invalide ou a expiré.' : '');
  const [info, setInfo] = useState(
    emailParam === 'updated' ? 'Votre nouvelle adresse email est confirmée.'
    : emailParam === 'invalid' ? ''
    : user.pendingEmail ? `Un lien de confirmation a été envoyé à ${user.pendingEmail}. Votre adresse actuelle reste active en attendant.`
    : ''
  );
  const [cookiePrefs, setCookiePrefs] = useState<CookieConsent>(() => getConsent() ?? { essential: true, analytics: false, marketing: false });
  const [cookieSaved, setCookieSaved] = useState(false);

  const handleSaveCookies = () => {
    saveConsent(cookiePrefs);
    setCookieSaved(true);
    setTimeout(() => setCookieSaved(false), 3000);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  };

  // Droit à l'effacement (RGPD art. 17)
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'SUPPRIMER') return;
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch('/api/auth/me', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'SUPPRIMER' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      window.location.href = '/?compte=supprime';
    } catch (err) {
      setDeleteError((err instanceof Error && err.message) || 'Erreur lors de la suppression');
      setDeleting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      const fullName = [form.prenom, form.nom].filter(Boolean).join(' ');
      if (fullName) setSidebarName(fullName);
      if (data.emailPending) {
        // L'email ne change qu'après confirmation : on réaffiche l'adresse actuelle
        setInfo(`Un lien de confirmation a été envoyé à ${form.email}. Votre adresse actuelle reste active en attendant.`);
        setForm(f => ({ ...f, email: sidebarEmail }));
      }
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const field = (id: keyof typeof form, label: string, type = 'text') => (
    <div>
      <label className="block text-[11px] uppercase tracking-widest text-neutral-500 mb-2">{label}</label>
      <input
        type={type}
        value={form[id]}
        onChange={e => setForm(f => ({ ...f, [id]: e.target.value }))}
        className="w-full border border-neutral-200 px-4 py-3 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 transition-colors bg-white"
      />
    </div>
  );

  return (
    <div className="pt-20 min-h-screen bg-neutral-50 flex justify-center">
      <div className="w-full max-w-5xl flex flex-col md:flex-row min-h-[calc(100vh-5rem)]">

        {/* ── Sidebar ── */}
        <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-neutral-200 bg-white flex flex-col">
          {/* Profil */}
          <div className="px-6 py-8 border-b border-neutral-100">
            <div className="w-12 h-12 rounded-full bg-neutral-900 flex items-center justify-center text-white font-medium text-lg mb-3">
              {sidebarName.charAt(0).toUpperCase()}
            </div>
            <p className="text-sm font-medium text-neutral-900 truncate">{sidebarName}</p>
            <p className="text-xs text-neutral-400 truncate mt-0.5">{sidebarEmail}</p>
          </div>

          {/* Nav */}
          <nav className="px-3 py-4">
            <p className="text-[10px] uppercase tracking-widest text-neutral-400 px-3 mb-3">Mon compte</p>
            {NAV.map(item => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm mb-1 transition-colors ${tab === item.id
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:bg-neutral-100'
                  }`}
              >
                <span>{item.icon}</span>
                {item.label}
                {item.id === 'commandes' && orders.length > 0 && (
                  <span className={`ml-auto text-xs px-1.5 py-0.5 rounded-full ${tab === item.id ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-600'}`}>
                    {orders.length}
                  </span>
                )}
              </button>
            ))}
            <div className="border-t border-neutral-100 mt-3 pt-3">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm text-red-500 hover:bg-red-50 transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Se déconnecter
              </button>
            </div>
          </nav>
        </aside>

        {/* ── Contenu ── */}
        <main className="flex-1 px-4 sm:px-8 py-8 sm:py-10 overflow-y-auto">

          {/* ── Mes commandes ── */}
          {tab === 'commandes' && (
            <>
              <div className="flex items-center justify-between mb-8">
                <h1 className="text-2xl font-serif text-neutral-900">Mes commandes</h1>
                <span className="text-xs text-neutral-400">{orders.length} commande{orders.length > 1 ? 's' : ''}</span>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-24 bg-white rounded-2xl border border-neutral-100">
                  <div className="w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-7 h-7 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
                    </svg>
                  </div>
                  <p className="text-neutral-500 text-sm mb-6">Vous n&apos;avez pas encore passé de commande.</p>
                  <Link
                    href="/boutique"
                    className="inline-block bg-neutral-900 text-white px-8 py-3 text-xs uppercase tracking-widest hover:bg-neutral-800 transition-colors rounded-lg"
                  >
                    Découvrir la boutique
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map(order => {
                    const s = STATUS_LABEL[order.status] ?? STATUS_LABEL.confirmed;
                    const date = order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
                      : '';
                    return (
                      <div key={order._id} className="bg-white rounded-2xl border border-neutral-100 overflow-hidden hover:border-neutral-200 transition-colors">

                        {/* En-tête commande */}
                        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-neutral-50 bg-neutral-50/50">
                          <div className="flex items-center gap-4">
                            <div>
                              <p className="text-[10px] uppercase tracking-widest text-neutral-400 mb-0.5">Commande</p>
                              <p className="text-sm font-mono font-semibold text-neutral-800">#{formatOrderNumber(order.orderNumber)}</p>
                            </div>
                            {date && (
                              <div className="h-8 w-px bg-neutral-200 hidden sm:block" />
                            )}
                            {date && (
                              <p className="text-xs text-neutral-400 hidden sm:block">{date}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full border ${s.color}`}>
                              {s.label}
                            </span>
                            {order.status !== 'cancelled' && (
                              <a
                                href={`/facture/${order._id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-xs text-neutral-500 bg-white border border-neutral-200 px-3 py-1.5 rounded-lg hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V19a2 2 0 002 2h14a2 2 0 002-2v-2" />
                                </svg>
                                Facture
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Articles */}
                        <div className="px-6 py-4 space-y-3">
                          {order.items.map((item, i) => (
                            <div key={i} className="flex items-center gap-4">
                              {item.image ? (
                                <div className="w-12 h-12 flex-shrink-0 overflow-hidden rounded-xl bg-neutral-50">
                                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                </div>
                              ) : (
                                <div className="w-12 h-12 flex-shrink-0 rounded-xl bg-neutral-100 flex items-center justify-center">
                                  <svg className="w-5 h-5 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
                                  </svg>
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-neutral-800 truncate">{item.name}</p>
                                <p className="text-xs text-neutral-400 mt-0.5">Qté : {item.qty}</p>
                              </div>
                              <span className="text-sm font-semibold text-neutral-700 flex-shrink-0">
                                {formatPrice((item.price * item.qty))}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Total */}
                        <div className="px-6 py-3 border-t border-neutral-100 flex justify-between items-center">
                          <p className="text-xs text-neutral-400 sm:hidden">{date}</p>
                          <p className="text-xs text-neutral-400 hidden sm:block">Total commande</p>
                          <p className="text-sm font-bold text-neutral-900">{formatPrice(order.total)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Mes infos ── */}
          {tab === 'infos' && (
            <>
              <h1 className="text-2xl font-serif text-neutral-900 mb-8">Mes informations</h1>

              <div className="bg-white border border-neutral-100 p-8 max-w-xl">
                <form onSubmit={handleSave} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {field('prenom', 'Prénom')}
                    {field('nom', 'Nom')}
                  </div>
                  {field('email', 'Email', 'email')}
                  <div className="border-t border-neutral-100 pt-4">
                    {field('telephone', 'Téléphone', 'tel')}
                    {field('adresse', 'Adresse')}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {field('cp', 'Code postal')}
                      {field('ville', 'Ville')}
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-widest text-neutral-500 mb-2">Pays</label>
                      <select
                        value={form.pays}
                        onChange={e => setForm(f => ({ ...f, pays: e.target.value }))}
                        className="w-full border border-neutral-200 px-4 py-3 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 bg-white"
                      >
                        {['France', 'Belgique', 'Suisse', 'Luxembourg', 'Canada'].map(p => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </div>

                  </div>

                  {error && <p className="text-red-500 text-sm">{error}</p>}
                  {info && <p className="text-emerald-700 text-sm">{info}</p>}

                  <div className="flex items-center gap-4 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-neutral-900 text-white px-8 py-3 text-xs uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-60 flex items-center gap-2"
                    >
                      {saving && <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                      {saving ? 'Sauvegarde…' : 'Enregistrer'}
                    </button>
                    {saved && <p className="text-emerald-600 text-sm">✓ Sauvegardé</p>}
                  </div>
                </form>
              </div>

              {/* ── Mes données (RGPD) ── */}
              <div className="mt-8 border border-neutral-200 bg-white p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-neutral-900 mb-1">Mes données personnelles</h3>
                  <p className="text-xs text-neutral-500 mb-3">
                    Téléchargez l&apos;ensemble des données associées à votre compte (profil et commandes) au format JSON.
                  </p>
                  {/* Lien vers une route API de téléchargement (pas une page) : <a> est voulu */}
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                  <a
                    href="/api/auth/me/export"
                    className="inline-block border border-neutral-900 text-neutral-900 px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-neutral-900 hover:text-white transition-colors"
                  >
                    Télécharger mes données
                  </a>
                </div>

                <div className="pt-6 border-t border-neutral-100">
                  <h3 className="text-sm font-medium text-red-600 mb-1">Supprimer mon compte</h3>
                  <p className="text-xs text-neutral-500 mb-3">
                    Votre compte et vos informations de profil seront définitivement supprimés. Vos factures sont
                    conservées 10 ans, comme l&apos;impose la loi, mais ne seront plus rattachées à un compte.
                    Tapez <strong>SUPPRIMER</strong> pour confirmer.
                  </p>
                  <div className="flex flex-wrap gap-3 items-center">
                    <input
                      type="text"
                      value={deleteConfirm}
                      onChange={e => setDeleteConfirm(e.target.value)}
                      aria-label="Tapez SUPPRIMER pour confirmer"
                      className="border border-neutral-200 px-3 py-2 text-sm w-40 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      disabled={deleteConfirm !== 'SUPPRIMER' || deleting}
                      className="bg-red-600 text-white px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-red-700 transition-colors disabled:opacity-40"
                    >
                      {deleting ? 'Suppression…' : 'Supprimer définitivement'}
                    </button>
                  </div>
                  {deleteError && <p className="text-red-500 text-sm mt-2">{deleteError}</p>}
                </div>
              </div>
            </>
          )}
          {/* ── Cookies ── */}
          {tab === 'cookies' && (
            <>
              <h1 className="text-2xl font-serif text-neutral-900 mb-8">Préférences cookies</h1>
              <div className="bg-white border border-neutral-100 p-8 max-w-xl">
                <p className="text-sm text-neutral-500 leading-relaxed mb-6">
                  Gérez vos préférences de cookies. Les cookies essentiels sont nécessaires au fonctionnement du site et ne peuvent pas être désactivés.
                </p>
                <div className="space-y-0 mb-8">
                  {([
                    { key: 'essential' as keyof CookieConsent, label: 'Essentiels', desc: 'Authentification, panier, session. Nécessaires au fonctionnement du site.', locked: true },
                    { key: 'analytics' as keyof CookieConsent, label: 'Mesure d\'audience', desc: 'Statistiques de fréquentation. Aucun outil de ce type n\'est utilisé actuellement : votre choix sera appliqué si nous en ajoutons.', locked: false },
                    { key: 'marketing' as keyof CookieConsent, label: 'Publicité', desc: 'Publicités personnalisées. Aucun outil de ce type n\'est utilisé actuellement : votre choix sera appliqué si nous en ajoutons.', locked: false },
                  ]).map(({ key, label, desc, locked }) => (
                    <div key={key} className="flex items-center gap-6 py-5 border-b border-neutral-100 last:border-0">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-900 mb-1">{label}</p>
                        <p className="text-xs text-neutral-400 leading-relaxed">{desc}</p>
                      </div>
                      {locked ? (
                        <span className="text-[10px] uppercase tracking-widest text-neutral-400 border border-neutral-200 px-2 py-1 whitespace-nowrap">
                          Toujours actif
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCookiePrefs(p => ({ ...p, [key]: !p[key] }))}
                          className={`relative shrink-0 w-10 h-5 rounded-full transition-colors ${cookiePrefs[key] ? 'bg-neutral-900' : 'bg-neutral-200'}`}
                        >
                          <span className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${cookiePrefs[key] ? 'translate-x-5' : 'translate-x-0'}`} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleSaveCookies}
                    className="bg-neutral-900 text-white px-8 py-3 text-xs uppercase tracking-widest hover:bg-neutral-800 transition-colors"
                  >
                    Enregistrer
                  </button>
                  {cookieSaved && <p className="text-emerald-600 text-sm">✓ Sauvegardé</p>}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
