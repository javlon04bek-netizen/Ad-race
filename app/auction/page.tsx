'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock, Gavel, TrendingUp } from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CountdownTimer } from '@/components/ui/CountdownTimer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { placeAtomicBid } from '@/lib/firestore-actions';
import { formatCurrency, formatTimeAgo } from '@/lib/i18n';

export default function LiveAuctionPage() {
  const {
    firebaseUser,
    userProfile,
    wallet,
    activeAuction,
    rankedAds,
    myAds,
    recentBids,
    settings,
    lang,
    t,
  } = useMarketplace();

  const approvedMyAds = useMemo(
    () => myAds.filter((a) => a.status === 'approved'),
    [myAds]
  );

  const [selectedAdId, setSelectedAdId] = useState('');
  const [bidAmountInput, setBidAmountInput] = useState('');
  const [maxAutoBidInput, setMaxAutoBidInput] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const minRequiredBid =
    (activeAuction?.highestBid || 0) + (activeAuction?.minBidIncrement || settings.minBidIncrement || 5);

  const effectiveAdId = selectedAdId || approvedMyAds[0]?.id || '';
  const selectedAd = approvedMyAds.find((a) => a.id === effectiveAdId);

  const parsedBid = Number(bidAmountInput.replace(/\s+/g, '')) || minRequiredBid;
  const parsedMaxAuto = maxAutoBidInput ? Number(maxAutoBidInput.replace(/\s+/g, '')) : undefined;
  const deltaNeeded = selectedAd ? Math.max(0, parsedBid - (selectedAd.currentBid || 0)) : parsedBid;

  const activeLeadingBid = useMemo(
    () => recentBids.find((b) => b.auctionId === activeAuction?.id && b.status === 'active'),
    [recentBids, activeAuction]
  );

  const handlePrepareBid = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!firebaseUser) {
      setErrorMsg(t.auction.loginPrompt);
      return;
    }
    if (!firebaseUser.emailVerified) {
      setErrorMsg(t.profile.emailUnverified);
      return;
    }
    if (!userProfile?.ageConfirmed18Plus) {
      setErrorMsg(t.profile.ageText);
      return;
    }
    if (!activeAuction || activeAuction.status !== 'active') {
      setErrorMsg(t.hero.waitingBadge);
      return;
    }
    if (!selectedAd) {
      setErrorMsg(t.auction.noApprovedAds);
      return;
    }
    if (parsedBid < minRequiredBid) {
      setErrorMsg(`${t.auction.minNextBid}: ${formatCurrency(minRequiredBid)}`);
      return;
    }
    if ((wallet?.availableBalance || 0) < deltaNeeded) {
      setErrorMsg(
        `${t.auction.reserveNeeded}: ${formatCurrency(deltaNeeded)} (${t.auction.walletBalance}: ${formatCurrency(wallet?.availableBalance || 0)})`
      );
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmBid = async () => {
    if (!firebaseUser || !userProfile || !activeAuction || !selectedAd) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      await placeAtomicBid({
        userId: firebaseUser.uid,
        userName: userProfile.businessName || userProfile.displayName,
        adId: selectedAd.id,
        auctionId: activeAuction.id,
        newBidAmount: parsedBid,
        maxAutoBid: parsedMaxAuto,
        previousLeadingBidId: activeLeadingBid?.id,
        settings,
      });
      setSuccessMsg(`${selectedAd.title} — ${formatCurrency(parsedBid)} OK`);
      setBidAmountInput('');
      setConfirmOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to place bid.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const myActiveBids = useMemo(
    () =>
      firebaseUser
        ? recentBids.filter((b) => b.bidderId === firebaseUser.uid)
        : [],
    [recentBids, firebaseUser]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header & Auction Round Status */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-semibold text-blue-700 mb-1">
                {activeAuction?.title || `${t.hero.roundActive} #1`}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {t.auction.title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                {t.auction.subtitlePrefix}{' '}
                <strong className="font-mono text-slate-900">
                  {formatCurrency(activeAuction?.minBidIncrement || settings.minBidIncrement || 5)}
                </strong>
                {t.auction.subtitleSuffix}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 shrink-0">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> {t.auction.remaining}
                </div>
                <div className="mt-1">
                  <CountdownTimer endsAt={activeAuction?.endsAt} />
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="text-[11px] text-slate-500">{t.auction.record}</div>
                <div className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900">
                  {formatCurrency(activeAuction?.highestBid || 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-500">{t.auction.totalBids}</div>
                <div className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900">
                  {activeAuction?.bidCount || 0}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Place Bid Panel */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Gavel className="w-5 h-5 text-blue-600" />
                  {t.auction.placeBid}
                </h2>
                {wallet && (
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {t.auction.available}: {formatCurrency(wallet.availableBalance || 0)}
                  </span>
                )}
              </div>

              {errorMsg && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              {!firebaseUser ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-sm text-slate-600">{t.auction.loginPrompt}</p>
                  <Link
                    href="/auth?next=/auction"
                    className="inline-flex items-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold"
                  >
                    {t.nav.login}
                  </Link>
                </div>
              ) : approvedMyAds.length === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-sm text-slate-600">{t.auction.noApprovedAds}</p>
                  <Link
                    href="/my-ads/new"
                    className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                  >
                    {t.hero.cta}
                  </Link>
                </div>
              ) : (
                <form onSubmit={handlePrepareBid} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.auction.selectAd}
                    </label>
                    <select
                      value={effectiveAdId}
                      onChange={(e) => setSelectedAdId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                    >
                      {approvedMyAds.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.title} ({formatCurrency(a.currentBid || 0)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.auction.newBidLabel}
                    </label>
                    <input
                      type="number"
                      min={minRequiredBid}
                      step="1"
                      value={bidAmountInput || minRequiredBid}
                      onChange={(e) => setBidAmountInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-xl"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      {t.auction.minNextBid}: {formatCurrency(minRequiredBid)}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.auction.maxAutoLabel}
                    </label>
                    <input
                      type="number"
                      min={minRequiredBid}
                      step="5"
                      value={maxAutoBidInput}
                      onChange={(e) => setMaxAutoBidInput(e.target.value)}
                      placeholder="100"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>{t.auction.reserveNeeded}:</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {formatCurrency(deltaNeeded)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>{t.auction.walletBalance}:</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(wallet?.availableBalance || 0)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-violet-700 transition-all"
                  >
                    {t.auction.placeBid}
                  </button>
                </form>
              )}
            </div>

            {firebaseUser && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                  {t.auction.myBids}
                </h3>
                {myActiveBids.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.auction.noBidsYet}</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myActiveBids.slice(0, 6).map((b) => (
                      <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-2">
                          <div className="font-semibold text-slate-900 truncate">{b.adTitle}</div>
                          <div className="text-slate-500">{b.status}</div>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
                          {formatCurrency(b.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Competing Ads & Live Bid History */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-violet-600" />
                  {t.auction.competingAds}
                </h2>
                <span className="text-xs text-slate-500">
                  {rankedAds.length} {t.auction.participants}
                </span>
              </div>

              {rankedAds.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">{t.auction.noCompetitors}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 pr-3">{t.table.colRank}</th>
                        <th className="py-2.5 pr-3">{t.table.colAd}</th>
                        <th className="py-2.5 pr-3 text-right">{t.table.colBid}</th>
                        <th className="py-2.5 text-right">{t.table.colScore}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rankedAds.slice(0, 8).map((ad) => (
                        <tr key={ad.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-3 font-mono tabular-nums font-bold text-slate-900">
                            #{ad.rank}
                          </td>
                          <td className="py-3 pr-3">
                            <Link
                              href={`/ads/${ad.id}`}
                              className="font-semibold text-slate-900 hover:text-blue-700"
                            >
                              {ad.title}
                            </Link>
                            <div className="text-xs text-slate-500">{ad.businessName}</div>
                          </td>
                          <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(ad.currentBid || 0)}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums font-bold text-blue-700">
                            {ad.computedTotalScore.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
                {t.auction.liveFeed}
              </h2>
              {recentBids.length === 0 ? (
                <p className="text-sm text-slate-500">{t.auction.noFeed}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentBids.slice(0, 15).map((b) => (
                    <div key={b.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{b.adTitle}</div>
                        <div className="text-xs text-slate-500">
                          {b.bidderName} · {formatTimeAgo(b.createdAt, lang)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums font-bold text-slate-900">
                          {formatCurrency(b.amount)}
                        </div>
                        <div className="text-[11px] text-slate-500">{b.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title={t.auction.confirmTitle}
        description={`${selectedAd?.title || ''} — ${formatCurrency(parsedBid)} (${t.auction.reserveNeeded}: ${formatCurrency(deltaNeeded)})`}
        confirmLabel={t.auction.confirmAction}
        loading={submitting}
        onConfirm={handleConfirmBid}
        onCancel={() => setConfirmOpen(false)}
      />

      <Footer />
    </div>
  );
}
