'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ExternalLink, Plus, Send, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SafeImage } from '@/components/ui/SafeImage';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatCurrency } from '@/lib/i18n';
import type { Advertisement, LanguageCode } from '@/lib/types';

const COPY: Record<
  LanguageCode,
  {
    loginSub: string;
    subtitle: string;
    newAdBtn: string;
    emptyTitle: string;
    emptySub: string;
    rankUnit: string;
    reasonPrefix: string;
    bidLabel: string;
    pointsLabel: string;
    pageBtn: string;
    bidBtn: string;
    submitReview: string;
    deleteDraftLabel: string;
    deleteTitle: string;
    deleteDescPrefix: string;
    deleteDescSuffix: string;
    deleteConfirm: string;
  }
> = {
  uz: {
    loginSub: 'Reklamalaringizni ko‘rish va boshqarish uchun tizimga kiring.',
    subtitle: 'Qoralama, tekshiruvdagi va faol reklama kampaniyalaringizni boshqaring.',
    newAdBtn: 'Yangi reklama yaratish',
    emptyTitle: 'Hali reklama qo‘shilmagan',
    emptySub: '5 bosqichli qulay usta orqali birinchi reklamangizni joylashtiring.',
    rankUnit: 'o‘rin',
    reasonPrefix: 'Sabab:',
    bidLabel: 'Stavka',
    pointsLabel: 'Ball',
    pageBtn: 'Sahifa',
    bidBtn: 'Stavka qo‘yish',
    submitReview: 'Tekshiruvga yuborish',
    deleteDraftLabel: 'Qoralamani o‘chirish',
    deleteTitle: 'Qoralamani o‘chirish',
    deleteDescPrefix: '"',
    deleteDescSuffix: '" qoralamasini butunlay o‘chirmoqchimisiz?',
    deleteConfirm: 'O‘chirish',
  },
  en: {
    loginSub: 'Sign in to view and manage your advertisement campaigns.',
    subtitle: 'Manage your draft, pending review, and active approved advertisements.',
    newAdBtn: 'Create New Ad',
    emptyTitle: 'No advertisements created yet',
    emptySub: 'Launch your first global campaign using our 5-step wizard.',
    rankUnit: 'rank',
    reasonPrefix: 'Reason:',
    bidLabel: 'Bid',
    pointsLabel: 'Pts',
    pageBtn: 'View',
    bidBtn: 'Place Bid',
    submitReview: 'Submit for Review',
    deleteDraftLabel: 'Delete draft',
    deleteTitle: 'Delete Draft',
    deleteDescPrefix: 'Permanently delete draft "',
    deleteDescSuffix: '"?',
    deleteConfirm: 'Delete',
  },
  ru: {
    loginSub: 'Войдите, чтобы просматривать и управлять вашими объявлениями.',
    subtitle: 'Управляйте черновиками, объявлениями на модерации и активными кампаниями.',
    newAdBtn: 'Создать объявление',
    emptyTitle: 'Объявлений пока нет',
    emptySub: 'Запустите первую кампанию через удобный 5-шаговый мастер.',
    rankUnit: 'место',
    reasonPrefix: 'Причина:',
    bidLabel: 'Ставка',
    pointsLabel: 'Баллы',
    pageBtn: 'Открыть',
    bidBtn: 'Сделать ставку',
    submitReview: 'На модерацию',
    deleteDraftLabel: 'Удалить черновик',
    deleteTitle: 'Удаление черновика',
    deleteDescPrefix: 'Удалить черновик «',
    deleteDescSuffix: '» навсегда?',
    deleteConfirm: 'Удалить',
  },
  tr: {
    loginSub: 'Reklamlarınızı görüntülemek ve yönetmek için giriş yapın.',
    subtitle: 'Taslak, incelemedeki ve onaylı reklam kampanyalarınızı yönetin.',
    newAdBtn: 'Yeni Reklam Oluştur',
    emptyTitle: 'Henüz reklam eklenmedi',
    emptySub: '5 adımlı sihirbaz ile ilk reklamınızı hemen oluşturun.',
    rankUnit: 'sıra',
    reasonPrefix: 'Neden:',
    bidLabel: 'Teklif',
    pointsLabel: 'Puan',
    pageBtn: 'Sayfa',
    bidBtn: 'Teklif Ver',
    submitReview: 'İncelemeye Gönder',
    deleteDraftLabel: 'Taslağı sil',
    deleteTitle: 'Taslağı Sil',
    deleteDescPrefix: '"',
    deleteDescSuffix: '" taslağını kalıcı olarak silmek istiyor musunuz?',
    deleteConfirm: 'Sil',
  },
  es: {
    loginSub: 'Inicia sesión para ver y gestionar tus campañas publicitarias.',
    subtitle: 'Administra tus borradores, anuncios en revisión y campañas activas.',
    newAdBtn: 'Crear Nuevo Anuncio',
    emptyTitle: 'Aún no hay anuncios creados',
    emptySub: 'Lanza tu primera campaña usando nuestro asistente de 5 pasos.',
    rankUnit: 'puesto',
    reasonPrefix: 'Motivo:',
    bidLabel: 'Puja',
    pointsLabel: 'Pts',
    pageBtn: 'Ver',
    bidBtn: 'Hacer Puja',
    submitReview: 'Enviar a Revisión',
    deleteDraftLabel: 'Eliminar borrador',
    deleteTitle: 'Eliminar Borrador',
    deleteDescPrefix: '¿Eliminar permanentemente el borrador "',
    deleteDescSuffix: '"?',
    deleteConfirm: 'Eliminar',
  },
};

export default function MyAdsPage() {
  const { firebaseUser, myAds, rankedAds, lang, t } = useMarketplace();
  const [deleteTarget, setDeleteTarget] = useState<Advertisement | null>(null);
  const [busyId, setBusyId] = useState('');
  const c = COPY[lang];

  const handleSubmitForReview = async (ad: Advertisement) => {
    setBusyId(ad.id);
    try {
      await updateDoc(doc(db, 'advertisements', ad.id), {
        status: 'pending_review',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `advertisements/${ad.id}`);
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteDoc(doc(db, 'advertisements', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `advertisements/${deleteTarget.id}`);
    } finally {
      setBusyId('');
    }
  };

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.nav.myAds}</h1>
          <p className="mt-2 text-sm text-slate-600">{c.loginSub}</p>
          <Link
            href="/auth?next=/my-ads"
            className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            {t.nav.login}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.nav.myAds}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{c.subtitle}</p>
          </div>
          <Link
            href="/my-ads/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-violet-700"
          >
            <Plus className="w-4 h-4" />
            {c.newAdBtn}
          </Link>
        </div>

        {myAds.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <h2 className="font-display text-lg font-bold text-slate-900">{c.emptyTitle}</h2>
            <p className="mt-1 text-sm text-slate-600">{c.emptySub}</p>
            <Link
              href="/my-ads/new"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {t.hero.cta}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myAds.map((ad) => {
              const ranked = rankedAds.find((r) => r.id === ad.id);
              return (
                <article
                  key={ad.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-5 flex gap-4">
                    <div className="w-24 h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                      <SafeImage
                        src={ad.coverUrl || ad.logoUrl}
                        alt={ad.title}
                        fallbackText={ad.businessName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span
                          className={`font-semibold ${
                            ad.status === 'approved'
                              ? 'text-emerald-700'
                              : ad.status === 'rejected' || ad.status === 'suspended'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {t.statuses[ad.status] || ad.status}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {ranked ? `#${ranked.rank} ${c.rankUnit}` : '—'}
                        </span>
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-900 truncate">
                        {ad.title}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {ad.businessName} · {ad.categoryName || t.podium.project}
                      </p>

                      {ad.rejectionReason && ad.status === 'rejected' && (
                        <p className="mt-2 text-xs text-red-700 bg-red-50 rounded-lg p-2">
                          {c.reasonPrefix} {ad.rejectionReason}
                        </p>
                      )}

                      <div className="mt-3 flex items-center gap-4 text-xs font-mono tabular-nums text-slate-700">
                        <span>
                          {c.bidLabel}: {formatCurrency(ad.currentBid || 0)}
                        </span>
                        <span>
                          {c.pointsLabel}: {ad.verifiedMissionPoints || 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/ads/${ad.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {c.pageBtn}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      {ad.status === 'approved' && (
                        <Link
                          href="/auction"
                          className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                        >
                          {c.bidBtn}
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {(ad.status === 'draft' || ad.status === 'rejected') && (
                        <button
                          type="button"
                          disabled={busyId === ad.id}
                          onClick={() => handleSubmitForReview(ad)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                        >
                          <Send className="w-3 h-3" />
                          {c.submitReview}
                        </button>
                      )}
                      {ad.status === 'draft' && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ad)}
                          className="p-1.5 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                          aria-label={c.deleteDraftLabel}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={c.deleteTitle}
        description={`${c.deleteDescPrefix}${deleteTarget?.title || ''}${c.deleteDescSuffix}`}
        confirmLabel={c.deleteConfirm}
        danger
        loading={Boolean(busyId)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Footer />
    </div>
  );
}
