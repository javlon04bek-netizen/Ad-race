'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
import {
  Award,
  Bell,
  CheckCheck,
  ExternalLink,
  Gavel,
  LayoutDashboard,
  Plus,
  Settings,
  Shield,
  Wallet as WalletIcon,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { formatCurrency, formatTimeAgo } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

const EXTRA_COPY: Record<
  LanguageCode,
  {
    loginRequiredSub: string;
    businessPanelSuffix: string;
    noChartAds: string;
    bidScoreTip: string;
    taskScoreTip: string;
    bidLegend: string;
    taskLegend: string;
    ctrLabel: string;
    noAdsYet: string;
    createFirstAd: string;
    unranked: string;
    rankUnit: string;
    ptsUnit: string;
    recentBidsTitle: string;
    noBids: string;
    completedMissionsTitle: string;
    noMissions: string;
    recentTxTitle: string;
    noTx: string;
  }
> = {
  uz: {
    loginRequiredSub: 'Reklamalar, USD stavkalar va hamyon statistikasini ko‘rish uchun hisobingizga kiring.',
    businessPanelSuffix: 'Shaxsiy boshqaruv paneli',
    noChartAds: 'Tahlil ko‘rinishi uchun avval reklama joylashtiring.',
    bidScoreTip: 'Stavka balli',
    taskScoreTip: 'Vazifa balli',
    bidLegend: 'Auksion stavkasi balli',
    taskLegend: 'Vazifa balli',
    ctrLabel: 'CTR (ko‘rishdan saytga o‘tish ulushi):',
    noAdsYet: 'Sizda hali reklama mavjud emas.',
    createFirstAd: 'Birinchi reklamani yaratish',
    unranked: 'Reytingdan tashqari',
    rankUnit: 'o‘rin',
    ptsUnit: 'ball',
    recentBidsTitle: 'So‘nggi stavkalar',
    noBids: 'Stavkalar tarixi bo‘sh.',
    completedMissionsTitle: 'Bajarilgan vazifalar',
    noMissions: 'Hali vazifalar bajarilmagan.',
    recentTxTitle: 'Oxirgi tranzaksiyalar',
    noTx: 'Tranzaksiyalar mavjud emas.',
  },
  en: {
    loginRequiredSub: 'Sign in to view your campaigns, USD bids, and wallet analytics.',
    businessPanelSuffix: 'Campaign Control Center',
    noChartAds: 'Launch an advertisement first to view score breakdown charts.',
    bidScoreTip: 'Bid score',
    taskScoreTip: 'Mission score',
    bidLegend: 'Auction bid score',
    taskLegend: 'Mission score',
    ctrLabel: 'CTR (click-through rate):',
    noAdsYet: 'You do not have any advertisements yet.',
    createFirstAd: 'Create first advertisement',
    unranked: 'Unranked',
    rankUnit: 'rank',
    ptsUnit: 'pts',
    recentBidsTitle: 'Recent Bids',
    noBids: 'No bids placed yet.',
    completedMissionsTitle: 'Completed Missions',
    noMissions: 'No missions completed yet.',
    recentTxTitle: 'Recent Transactions',
    noTx: 'No transactions yet.',
  },
  ru: {
    loginRequiredSub: 'Войдите в аккаунт для просмотра кампаний, USD ставок и статистики кошелька.',
    businessPanelSuffix: 'Панель управления кампаниями',
    noChartAds: 'Разместите рекламу, чтобы увидеть структуру баллов.',
    bidScoreTip: 'Балл ставки',
    taskScoreTip: 'Балл заданий',
    bidLegend: 'Балл USD ставки',
    taskLegend: 'Балл заданий',
    ctrLabel: 'CTR (конверсия переходов):',
    noAdsYet: 'У вас пока нет объявлений.',
    createFirstAd: 'Создать первое объявление',
    unranked: 'Вне рейтинга',
    rankUnit: 'место',
    ptsUnit: 'б.',
    recentBidsTitle: 'Последние ставки',
    noBids: 'История ставок пуста.',
    completedMissionsTitle: 'Выполненные задания',
    noMissions: 'Задания ещё не выполнялись.',
    recentTxTitle: 'Последние транзакции',
    noTx: 'Транзакций пока нет.',
  },
  tr: {
    loginRequiredSub: 'Kampanyalarınızı, USD tekliflerinizi ve cüzdan istatistiklerinizi görmek için giriş yapın.',
    businessPanelSuffix: 'Kişisel Yönetim Paneli',
    noChartAds: 'Puan analizini görmek için önce bir reklam oluşturun.',
    bidScoreTip: 'Teklif puanı',
    taskScoreTip: 'Görev puanı',
    bidLegend: 'Açık artırma teklif puanı',
    taskLegend: 'Görev puanı',
    ctrLabel: 'CTR (tıklama oranı):',
    noAdsYet: 'Henüz hiç reklamınız yok.',
    createFirstAd: 'İlk reklamı oluştur',
    unranked: 'Sıralama dışı',
    rankUnit: 'sıra',
    ptsUnit: 'puan',
    recentBidsTitle: 'Son Teklifler',
    noBids: 'Henüz teklif geçmişi yok.',
    completedMissionsTitle: 'Tamamlanan Görevler',
    noMissions: 'Henüz tamamlanan görev yok.',
    recentTxTitle: 'Son İşlemler',
    noTx: 'Henüz işlem yok.',
  },
  es: {
    loginRequiredSub: 'Inicia sesión para ver tus campañas, pujas en USD y estadísticas de billetera.',
    businessPanelSuffix: 'Panel de Control',
    noChartAds: 'Publica tu primer anuncio para visualizar el desglose de puntuación.',
    bidScoreTip: 'Puntos de puja',
    taskScoreTip: 'Puntos de misión',
    bidLegend: 'Puntuación de puja',
    taskLegend: 'Puntuación de misión',
    ctrLabel: 'CTR (tasa de clics):',
    noAdsYet: 'Aún no tienes anuncios publicados.',
    createFirstAd: 'Crear primer anuncio',
    unranked: 'Sin clasificar',
    rankUnit: 'puesto',
    ptsUnit: 'pts',
    recentBidsTitle: 'Últimas Pujas',
    noBids: 'Sin pujas registradas.',
    completedMissionsTitle: 'Misiones Completadas',
    noMissions: 'Aún no hay misiones completadas.',
    recentTxTitle: 'Últimas Transacciones',
    noTx: 'Sin transacciones todavía.',
  },
};

export default function DashboardPage() {
  const {
    firebaseUser,
    userProfile,
    wallet,
    isAdmin,
    myAds,
    rankedAds,
    recentBids,
    myCompletions,
    myTransactions,
    notifications,
    unreadCount,
    lang,
    t,
  } = useMarketplace();

  const extra = EXTRA_COPY[lang];

  const myRankedAds = useMemo(() => {
    return myAds.map((ad) => {
      const found = rankedAds.find((r) => r.id === ad.id);
      return {
        ...ad,
        rank: found?.rank ?? null,
        computedScore: found?.computedTotalScore ?? ad.totalScore ?? 0,
        computedBidScore: found?.computedBidScore ?? ad.bidScore ?? 0,
        computedTaskScore: found?.computedTaskScore ?? ad.taskScore ?? 0,
      };
    });
  }, [myAds, rankedAds]);

  const highestRank = useMemo(() => {
    const ranks = myRankedAds.map((a) => a.rank).filter((r): r is number => r !== null);
    return ranks.length > 0 ? Math.min(...ranks) : null;
  }, [myRankedAds]);

  const myBids = useMemo(() => {
    if (!firebaseUser) return [];
    return recentBids.filter((b) => b.bidderId === firebaseUser.uid);
  }, [recentBids, firebaseUser]);

  const markNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch {
      // Ignore transient
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.forEach((n) => {
      batch.update(doc(db, 'notifications', n.id), { read: true });
    });
    await batch.commit();
  };

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.nav.dashboard}</h1>
          <p className="mt-2 text-sm text-slate-600">{extra.loginRequiredSub}</p>
          <Link
            href="/auth?next=/dashboard"
            className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
          >
            {t.nav.login}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const totalViews = myAds.reduce((sum, a) => sum + (a.viewsCount || 0), 0);
  const totalClicks = myAds.reduce((sum, a) => sum + (a.clicksCount || 0), 0);
  const activeAdsCount = myAds.filter((a) => a.status === 'approved').length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Dashboard Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
              <LayoutDashboard className="w-6 h-6 text-blue-600" />
              {t.dashboard.hello}, {userProfile?.displayName || firebaseUser.displayName || 'User'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {userProfile?.businessName
                ? `${userProfile.businessName} · ${extra.businessPanelSuffix}`
                : t.dashboard.subtitleDefault}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-violet-200 bg-violet-50 text-violet-800 text-xs font-semibold hover:bg-violet-100"
              >
                <Shield className="w-4 h-4" />
                {t.footer.adminPanel}
              </Link>
            )}
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              <Settings className="w-4 h-4" />
              {t.footer.settings}
            </Link>
            <Link
              href="/my-ads/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-violet-700"
            >
              <Plus className="w-4 h-4" />
              {t.nav.addAd}
            </Link>
          </div>
        </div>

        {/* 6 Overview KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{t.dashboard.totalAds}</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900">
              {myAds.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{t.dashboard.activeAds}</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-bold text-emerald-700">
              {activeAdsCount}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{t.dashboard.bestRank}</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-bold text-blue-700">
              {highestRank ? `#${highestRank}` : '—'}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{t.dashboard.available}</div>
            <div className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 truncate">
              {formatCurrency(wallet?.availableBalance || 0)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{t.dashboard.reserved}</div>
            <div className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 truncate">
              {formatCurrency(wallet?.reservedBalance || 0)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{t.dashboard.points}</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-bold text-violet-700">
              {userProfile?.totalMissionPoints || 0}
            </div>
          </div>
        </div>

        {/* Performance & Ranking Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900 mb-4">
              {t.dashboard.chartTitle}
            </h2>
            {myRankedAds.length === 0 ? (
              <p className="text-xs text-slate-500 py-6">{extra.noChartAds}</p>
            ) : (
              <div className="space-y-4">
                {myRankedAds.slice(0, 4).map((ad) => (
                  <div key={ad.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 truncate max-w-[230px]">
                        {ad.title}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {ad.computedScore.toFixed(1)} / 100
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                      <div
                        className="h-full bg-blue-600"
                        style={{ width: `${ad.computedBidScore}%` }}
                        title={`${extra.bidScoreTip}: ${ad.computedBidScore.toFixed(1)}`}
                      />
                      <div
                        className="h-full bg-violet-500"
                        style={{ width: `${ad.computedTaskScore}%` }}
                        title={`${extra.taskScoreTip}: ${ad.computedTaskScore.toFixed(1)}`}
                      />
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                    {extra.bidLegend}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-violet-500 inline-block" />
                    {extra.taskLegend}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900 mb-4">
              {t.dashboard.statsTitle}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">{t.dashboard.views}</div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {totalViews}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">{t.dashboard.clicks}</div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {totalClicks}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">{t.dashboard.bids}</div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {myBids.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">{t.dashboard.tasks}</div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {myCompletions.length}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600">
              {extra.ctrLabel}{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '0.0'}%
              </strong>
            </div>
          </div>
        </div>

        {/* My Ads + Notifications */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                {t.dashboard.myAds}
              </h2>
              <Link href="/my-ads" className="text-xs font-semibold text-blue-700 hover:underline">
                {t.dashboard.manageAll}
              </Link>
            </div>
            {myRankedAds.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-slate-600">{extra.noAdsYet}</p>
                <Link
                  href="/my-ads/new"
                  className="mt-3 inline-flex px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  {extra.createFirstAd}
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myRankedAds.slice(0, 5).map((ad) => (
                  <div key={ad.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate">{ad.title}</div>
                      <div className="text-xs text-slate-500">
                        {t.statuses[ad.status] || ad.status} ·{' '}
                        {ad.rank ? `#${ad.rank} ${extra.rankUnit}` : extra.unranked} ·{' '}
                        {ad.computedScore.toFixed(1)} {extra.ptsUnit}
                      </div>
                    </div>
                    <Link
                      href={`/ads/${ad.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      {t.table.viewShort}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notifications Center */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                {t.dashboard.notifications} ({unreadCount})
              </h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  {t.dashboard.markAllRead}
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">{t.dashboard.noNotifs}</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.read && void markNotificationRead(n.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      n.read ? 'bg-white' : 'bg-blue-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900">{n.title}</div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatTimeAgo(n.createdAt, lang)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom 3 quick sections: Bids, Completed Missions, Transactions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Gavel className="w-4 h-4 text-blue-600" />
                {extra.recentBidsTitle}
              </h3>
              <Link href="/auction" className="text-xs font-semibold text-blue-700">
                {t.nav.auction} →
              </Link>
            </div>
            {myBids.length === 0 ? (
              <p className="text-xs text-slate-500">{extra.noBids}</p>
            ) : (
              <div className="space-y-2.5">
                {myBids.slice(0, 4).map((b) => (
                  <div key={b.id} className="flex justify-between text-xs">
                    <span className="text-slate-700 truncate max-w-[160px]">{b.adTitle}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(b.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-violet-600" />
                {extra.completedMissionsTitle}
              </h3>
              <Link href="/missions" className="text-xs font-semibold text-blue-700">
                {t.nav.missions} →
              </Link>
            </div>
            {myCompletions.length === 0 ? (
              <p className="text-xs text-slate-500">{extra.noMissions}</p>
            ) : (
              <div className="space-y-2.5">
                {myCompletions.slice(0, 4).map((c) => (
                  <div key={c.id} className="flex justify-between text-xs">
                    <span className="text-slate-700 truncate max-w-[170px]">{c.missionTitle}</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      +{c.pointsAwarded} {extra.ptsUnit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <WalletIcon className="w-4 h-4 text-slate-700" />
                {extra.recentTxTitle}
              </h3>
              <Link href="/wallet" className="text-xs font-semibold text-blue-700">
                {t.nav.wallet} →
              </Link>
            </div>
            {myTransactions.length === 0 ? (
              <p className="text-xs text-slate-500">{extra.noTx}</p>
            ) : (
              <div className="space-y-2.5">
                {myTransactions.slice(0, 4).map((tx) => (
                  <div key={tx.id} className="flex justify-between text-xs">
                    <span className="text-slate-700 truncate max-w-[160px]">{tx.description}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
