'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Search,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SafeImage } from '@/components/ui/SafeImage';
import { CountdownTimer } from '@/components/ui/CountdownTimer';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { formatCurrency, formatTimeAgo, getCategoryName, type AppDictionary } from '@/lib/i18n';
import { toMillis, type RankedAdvertisement } from '@/lib/ranking';
import type { LanguageCode } from '@/lib/types';

type SortOption = 'score' | 'bid' | 'missions' | 'recent';

function PodiumCard({
  ad,
  place,
  t,
}: {
  ad: RankedAdvertisement;
  place: 1 | 2 | 3;
  t: AppDictionary;
}) {
  const isFirst = place === 1;
  const accentStyles =
    place === 1
      ? {
          ring: 'border-amber-300 bg-gradient-to-b from-amber-50/60 via-white to-white shadow-md',
          rankBadge: 'bg-amber-500 text-white',
          label: t.podium.place1,
          labelColor: 'text-amber-800',
          orderClass: 'order-1 md:order-2 md:-mt-4',
        }
      : place === 2
        ? {
            ring: 'border-slate-300 bg-gradient-to-b from-slate-100/70 via-white to-white shadow-sm',
            rankBadge: 'bg-slate-600 text-white',
            label: t.podium.place2,
            labelColor: 'text-slate-700',
            orderClass: 'order-2 md:order-1',
          }
        : {
            ring: 'border-orange-200 bg-gradient-to-b from-orange-50/50 via-white to-white shadow-sm',
            rankBadge: 'bg-amber-700 text-white',
            label: t.podium.place3,
            labelColor: 'text-amber-900',
            orderClass: 'order-3 md:order-3',
          };

  return (
    <article
      className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 ${accentStyles.ring} ${accentStyles.orderClass}`}
    >
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className={`text-xs font-semibold ${accentStyles.labelColor}`}>
            {accentStyles.label}
          </span>
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono tabular-nums text-sm font-bold shrink-0 ${accentStyles.rankBadge}`}
          >
            #{place}
          </span>
        </div>

        <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 mb-4">
          <SafeImage
            src={ad.coverUrl || ad.logoUrl}
            alt={ad.title}
            fallbackText={ad.businessName}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5 flex-wrap">
          <span className="font-medium text-slate-700">{ad.businessName}</span>
          <span aria-hidden="true">·</span>
          <span>{ad.categoryName || t.podium.project}</span>
          {ad.verified && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.podium.verified}
              </span>
            </>
          )}
        </div>

        <h3
          className={`font-display font-bold text-slate-900 leading-snug ${
            isFirst ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'
          }`}
        >
          {ad.title}
        </h3>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-200/80 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-left">
          <div>
            <div className="text-[11px] text-slate-500">{t.podium.currentBid}</div>
            <div className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-slate-900 mt-0.5">
              {formatCurrency(ad.currentBid || 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">{t.podium.missionPts}</div>
            <div className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-slate-900 mt-0.5">
              {ad.verifiedMissionPoints || 0} {t.hero.ptsUnit}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">{t.podium.totalScore}</div>
            <div className="font-mono tabular-nums text-sm sm:text-base font-bold text-blue-700 mt-0.5">
              {ad.computedTotalScore.toFixed(1)} / 100
            </div>
          </div>
        </div>

        <Link
          href={`/ads/${ad.id}`}
          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            isFirst
              ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          {t.podium.viewAd}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}

export function LiveLeaderboardClient() {
  const {
    rankedAds,
    categories,
    activeAuction,
    settings,
    dataLoading,
    firebaseUser,
    lang,
    t,
  } = useMarketplace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('score');
  const [visibleCount, setVisibleCount] = useState(10);

  const topThree = rankedAds.slice(0, 3);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, getCategoryName(c, lang as LanguageCode)));
    return map;
  }, [categories, lang]);

  const filteredRemaining = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = rankedAds.filter((ad) => {
      if (selectedCategory !== 'all' && ad.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        ad.title.toLowerCase().includes(q) ||
        ad.businessName.toLowerCase().includes(q) ||
        (ad.categoryName || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'bid') {
      return [...list].sort((a, b) => (b.currentBid || 0) - (a.currentBid || 0));
    }
    if (sortBy === 'missions') {
      return [...list].sort(
        (a, b) => (b.verifiedMissionPoints || 0) - (a.verifiedMissionPoints || 0)
      );
    }
    if (sortBy === 'recent') {
      return [...list].sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    }
    return list;
  }, [rankedAds, searchQuery, selectedCategory, sortBy]);

  const paginatedList = useMemo(() => {
    const base =
      !searchQuery.trim() && selectedCategory === 'all' && sortBy === 'score'
        ? filteredRemaining.slice(3)
        : filteredRemaining;
    return base.slice(0, visibleCount);
  }, [filteredRemaining, searchQuery, selectedCategory, sortBy, visibleCount]);

  const totalAfterPodium =
    !searchQuery.trim() && selectedCategory === 'all' && sortBy === 'score'
      ? Math.max(0, filteredRemaining.length - 3)
      : filteredRemaining.length;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50/80 to-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <p className="text-xs font-semibold tracking-wide text-blue-700">
                    {t.hero.kicker}
                  </p>
                  <LanguageSwitcher />
                </div>
                <h1
                  className="font-display font-extrabold text-slate-900 tracking-tight leading-[1.08]"
                  style={{ fontSize: 'clamp(2.1rem, 4vw, 3.4rem)', textWrap: 'balance' }}
                >
                  {t.hero.headline}
                </h1>
                <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                  {settings.bidWeight}% + {settings.taskWeight}% — {t.hero.subtitle}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href={firebaseUser ? '/my-ads/new' : '/auth?next=/my-ads/new'}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:from-blue-700 hover:to-violet-700 transition-all whitespace-nowrap shrink-0"
                  >
                    {t.hero.cta}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/auction"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.hero.exploreCta}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="h-full min-h-[240px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <SafeImage
                    src="/images/hero_arena_abstract.jpg"
                    alt="AD RACE"
                    fallbackText="AD RACE"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-column Auction Status & Hybrid Formula KPI Strip */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">{t.hero.auctionStatusLabel}</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-slate-900">
                    {activeAuction?.status === 'active'
                      ? `${t.hero.roundActive} #${activeAuction.roundNumber}`
                      : activeAuction?.status === 'paused'
                        ? t.hero.roundPaused
                        : t.hero.roundEnded}
                  </span>
                  <span className="text-xs font-medium text-emerald-700">
                    {activeAuction?.status === 'active' ? t.hero.liveBadge : t.hero.waitingBadge}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  {t.hero.remainingTime}
                </div>
                <div className="mt-1">
                  <CountdownTimer endsAt={activeAuction?.endsAt} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">{t.hero.highestBid}</div>
                <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-slate-900">
                  {formatCurrency(activeAuction?.highestBid || 0)}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">{t.hero.formulaLabel}</div>
                <div className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900">
                  {settings.bidWeight}% {t.hero.bidWord} + {settings.taskWeight}% {t.hero.taskWord} = 100
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TOP 3 Podium Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {t.podium.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{t.podium.subtitle}</p>
            </div>
            <Link
              href="/rules"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              {t.podium.howCalculated} →
            </Link>
          </div>

          {dataLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-96 rounded-2xl border border-slate-200 bg-slate-50 animate-pulse"
                />
              ))}
            </div>
          ) : topThree.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
              <Award className="w-8 h-8 text-blue-600 mx-auto mb-3" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {t.podium.emptyTitle}
              </h3>
              <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
                {t.podium.emptySubtitle}
              </p>
              <Link
                href={firebaseUser ? '/my-ads/new' : '/auth?next=/my-ads/new'}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-violet-700"
              >
                {t.hero.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              {topThree[1] && (
                <PodiumCard
                  ad={{
                    ...topThree[1],
                    categoryName:
                      categoryLabelMap.get(topThree[1].categoryId) || topThree[1].categoryName,
                  }}
                  place={2}
                  t={t}
                />
              )}
              {topThree[0] && (
                <PodiumCard
                  ad={{
                    ...topThree[0],
                    categoryName:
                      categoryLabelMap.get(topThree[0].categoryId) || topThree[0].categoryName,
                  }}
                  place={1}
                  t={t}
                />
              )}
              {topThree[2] && (
                <PodiumCard
                  ad={{
                    ...topThree[2],
                    categoryName:
                      categoryLabelMap.get(topThree[2].categoryId) || topThree[2].categoryName,
                  }}
                  place={3}
                  t={t}
                />
              )}
            </div>
          )}
        </section>

        {/* Full Live Leaderboard Table & Controls */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            {/* Filter Toolbar */}
            <div className="p-4 sm:p-6 border-b border-slate-200 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">{t.table.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {rankedAds.length} {t.table.countSuffix}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[210px] sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.table.searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <select
                  aria-label={t.table.allCategories}
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <option value="all">{t.table.allCategories}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c, lang)}
                    </option>
                  ))}
                </select>

                <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                  <select
                    aria-label={t.table.sortScore}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="text-sm text-slate-700 bg-transparent focus:outline-none"
                  >
                    <option value="score">{t.table.sortScore}</option>
                    <option value="bid">{t.table.sortBid}</option>
                    <option value="missions">{t.table.sortMissions}</option>
                    <option value="recent">{t.table.sortRecent}</option>
                  </select>
                </div>
              </div>
            </div>

            {paginatedList.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-600">
                  {rankedAds.length <= 3 && !searchQuery && selectedCategory === 'all'
                    ? t.table.emptyDefault
                    : t.table.emptyFiltered}
                </p>
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4">{t.table.colRank}</th>
                        <th className="py-3 px-4">{t.table.colAd}</th>
                        <th className="py-3 px-4">{t.table.colCategory}</th>
                        <th className="py-3 px-4 text-right">{t.table.colBid}</th>
                        <th className="py-3 px-4 text-right">{t.table.colMissions}</th>
                        <th className="py-3 px-4 text-right">{t.table.colScore}</th>
                        <th className="py-3 px-4 text-right">{t.table.colUpdated}</th>
                        <th className="py-3 px-4 text-right">{t.table.colAction}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {paginatedList.map((ad) => (
                        <tr key={ad.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-mono tabular-nums font-bold text-slate-900">
                            #{ad.rank}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                                <SafeImage
                                  src={ad.logoUrl || ad.coverUrl}
                                  alt={ad.businessName}
                                  fallbackText={ad.businessName}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate max-w-[260px]">
                                  {ad.title}
                                </div>
                                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                                  <span>{ad.businessName}</span>
                                  {ad.verified && (
                                    <span className="inline-flex items-center gap-0.5 text-blue-700">
                                      · <CheckCircle2 className="w-3 h-3" /> {t.podium.verified}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 text-xs font-medium">
                            {categoryLabelMap.get(ad.categoryId) || ad.categoryName || t.podium.project}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(ad.currentBid || 0)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {ad.verifiedMissionPoints || 0} {t.hero.ptsUnit}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="font-mono tabular-nums font-bold text-blue-700">
                              {ad.computedTotalScore.toFixed(1)}
                            </div>
                            <div className="font-mono tabular-nums text-[11px] text-slate-400">
                              {ad.computedBidScore.toFixed(1)} + {ad.computedTaskScore.toFixed(1)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right text-xs text-slate-500">
                            {formatTimeAgo(ad.updatedAt, lang)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Link
                              href={`/ads/${ad.id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                            >
                              {t.podium.viewAd}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100">
                  {paginatedList.map((ad) => (
                    <div key={ad.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono tabular-nums text-sm font-bold text-slate-900 w-7 shrink-0">
                            #{ad.rank}
                          </span>
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                            <SafeImage
                              src={ad.logoUrl || ad.coverUrl}
                              alt={ad.businessName}
                              fallbackText={ad.businessName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-slate-900 truncate">
                              {ad.title}
                            </div>
                            <div className="text-xs text-slate-500">
                              {ad.businessName} ·{' '}
                              {categoryLabelMap.get(ad.categoryId) || ad.categoryName || t.podium.project}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-bold text-blue-700 shrink-0">
                          {ad.computedTotalScore.toFixed(1)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                        <span className="font-mono tabular-nums font-medium">
                          {formatCurrency(ad.currentBid || 0)} · {ad.verifiedMissionPoints || 0}{' '}
                          {t.hero.ptsUnit}
                        </span>
                        <Link
                          href={`/ads/${ad.id}`}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          {t.table.viewShort} →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {visibleCount < totalAfterPodium && (
              <div className="p-4 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 10)}
                  className="px-5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  {t.table.loadMore} ({totalAfterPodium - visibleCount} {t.table.remaining})
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Transparent Hybrid Formula Explanation */}
        <section className="border-t border-slate-200 bg-slate-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {t.pillars.p1Title} ({settings.bidWeight}%)
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.pillars.p1Desc}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center mb-4">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {t.pillars.p2Title} ({settings.taskWeight}%)
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.pillars.p2Desc}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {t.pillars.p3Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.pillars.p3Desc}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
