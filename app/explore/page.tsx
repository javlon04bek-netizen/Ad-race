'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ExternalLink, Search } from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SafeImage } from '@/components/ui/SafeImage';
import { formatCurrency, getCategoryName } from '@/lib/i18n';

export default function ExplorePage() {
  const { rankedAds, categories, dataLoading, lang, t } = useMarketplace();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [onlyVerified, setOnlyVerified] = useState(false);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, getCategoryName(c, lang)));
    return map;
  }, [categories, lang]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rankedAds.filter((ad) => {
      if (categoryId !== 'all' && ad.categoryId !== categoryId) return false;
      if (onlyVerified && !ad.verified) return false;
      if (!q) return true;
      return (
        ad.title.toLowerCase().includes(q) ||
        ad.businessName.toLowerCase().includes(q) ||
        ad.description.toLowerCase().includes(q)
      );
    });
  }, [rankedAds, search, categoryId, onlyVerified]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.explore.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.explore.subtitle}</p>
          </div>
          <Link
            href="/my-ads/new"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-violet-700 whitespace-nowrap shrink-0"
          >
            {t.explore.cta}
          </Link>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryId('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryId === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.explore.all}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  categoryId === cat.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {getCategoryName(cat, lang)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.explore.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyVerified}
                onChange={(e) => setOnlyVerified(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              {t.explore.onlyVerified}
            </label>
          </div>
        </div>

        {/* Grid */}
        {dataLoading ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-80 rounded-2xl border border-slate-200 bg-slate-50 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center space-y-3">
            <p className="text-sm text-slate-600">{t.explore.empty}</p>
            <Link
              href="/my-ads/new"
              className="inline-flex px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {t.hero.cta}
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((ad) => (
              <article
                key={ad.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] bg-slate-100 border-b border-slate-100 overflow-hidden">
                    <SafeImage
                      src={ad.coverUrl || ad.logoUrl}
                      alt={ad.title}
                      fallbackText={ad.businessName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                      <span>
                        #{ad.rank} · {categoryLabelMap.get(ad.categoryId) || ad.categoryName || t.podium.project}
                      </span>
                      {ad.verified && (
                        <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t.podium.verified}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {ad.title}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-slate-500">{ad.businessName}</p>
                    <p className="mt-2.5 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {ad.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">{t.explore.scoreBidLabel}</div>
                    <div className="font-mono tabular-nums text-xs font-bold text-slate-900">
                      {ad.computedTotalScore.toFixed(1)} · {formatCurrency(ad.currentBid || 0)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/ads/${ad.id}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
                    >
                      {t.explore.details}
                    </Link>
                    <a
                      href={ad.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={ad.businessName}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
