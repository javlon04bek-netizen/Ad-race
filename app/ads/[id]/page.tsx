'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Flag,
  MousePointerClick,
  TrendingUp,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { recordAdEngagement, submitAbuseReport } from '@/lib/firestore-actions';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SafeImage } from '@/components/ui/SafeImage';
import { CountdownTimer } from '@/components/ui/CountdownTimer';
import { formatCurrency, formatTimeAgo, isSafeHttpUrl } from '@/lib/i18n';
import type { Advertisement } from '@/lib/types';

export default function AdvertisementDetailPage() {
  const params = useParams();
  const adId = typeof params?.id === 'string' ? params.id : '';

  const {
    rankedAds,
    myAds,
    recentBids,
    activeAuction,
    firebaseUser,
    settings,
    lang,
    t,
  } = useMarketplace();

  const [fetchedAd, setFetchedAd] = useState<Advertisement | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading information');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const viewRecordedRef = useRef(false);

  const rankedMatch = rankedAds.find((a) => a.id === adId);
  const myMatch = myAds.find((a) => a.id === adId);
  const ad = rankedMatch || myMatch || fetchedAd;

  useEffect(() => {
    if (!adId) return;
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'advertisements', adId));
        if (active && snap.exists()) {
          setFetchedAd(snap.data() as Advertisement);
        }
      } catch {
        // Fallback to rankedMatch
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [adId]);

  useEffect(() => {
    if (!ad || ad.isDemo || viewRecordedRef.current) return;
    if (!firebaseUser) return;
    viewRecordedRef.current = true;
    void recordAdEngagement(ad.id, 'viewsCount');
  }, [ad, firebaseUser]);

  const adBids = recentBids.filter((b) => b.adId === adId);

  const handleOutboundClick = () => {
    if (ad && !ad.isDemo && firebaseUser) {
      void recordAdEngagement(ad.id, 'clicksCount');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !ad) return;
    try {
      await submitAbuseReport({
        adId: ad.id,
        adTitle: ad.title,
        reporterId: firebaseUser.uid,
        reason: reportReason,
        details: reportDetails,
      });
      setReportStatus('Report submitted to moderation.');
      setReportDetails('');
      setTimeout(() => {
        setReportOpen(false);
        setReportStatus('');
      }, 1500);
    } catch {
      setReportStatus('Failed to submit report.');
    }
  };

  if (loading && !ad) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-12">
          <div className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Advertisement Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This listing may have been removed or is pending moderation approval.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.nav.leaderboard}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const bidScore = rankedMatch ? rankedMatch.computedBidScore : ad.bidScore || 0;
  const taskScore = rankedMatch ? rankedMatch.computedTaskScore : ad.taskScore || 0;
  const totalScore = rankedMatch ? rankedMatch.computedTotalScore : ad.totalScore || 0;
  const safeWebsite = isSafeHttpUrl(ad.websiteUrl) ? ad.websiteUrl : '#';

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.nav.leaderboard}
          </Link>
          {firebaseUser && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600"
            >
              <Flag className="w-3.5 h-3.5" />
              Report
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Ad Profile */}
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
              <div className="aspect-[16/9] bg-slate-100 border-b border-slate-200 overflow-hidden">
                <SafeImage
                  src={ad.coverUrl || ad.logoUrl}
                  alt={ad.title}
                  fallbackText={ad.businessName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
                  <span className="font-semibold text-slate-700">{ad.businessName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ad.categoryName || t.podium.project}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.statuses[ad.status] || ad.status}</span>
                  {ad.verified && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.podium.verified}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                  {ad.title}
                </h1>

                <p className="mt-4 text-base text-slate-700 leading-relaxed whitespace-pre-line">
                  {ad.description}
                </p>

                <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
                  <a
                    href={safeWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleOutboundClick}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-violet-700 transition-all"
                  >
                    Visit Website
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  {ad.socialUrl && isSafeHttpUrl(ad.socialUrl) && (
                    <a
                      href={ad.socialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Social / Telegram
                    </a>
                  )}

                  {ad.contactInfo && (
                    <span className="text-xs font-mono text-slate-600 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                      {ad.contactInfo}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bid & Ranking History */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
                {t.auction.liveFeed}
              </h2>
              {adBids.length === 0 ? (
                <p className="text-sm text-slate-500">{t.auction.noFeed}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {adBids.map((b) => (
                    <div key={b.id} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-medium text-slate-900">{b.bidderName}</span>
                        <span className="ml-2 text-xs text-slate-500">
                          {formatTimeAgo(b.createdAt, lang)}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(b.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{t.table.colRank}</span>
                <span className="font-mono tabular-nums text-2xl font-extrabold text-slate-900">
                  {rankedMatch ? `#${rankedMatch.rank}` : '—'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">{t.podium.totalScore}</span>
                  <span className="font-mono tabular-nums text-xl font-bold text-blue-700">
                    {totalScore.toFixed(2)} / 100
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">
                        {t.hero.bidWord} ({settings.bidWeight}%)
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {bidScore.toFixed(2)} / {settings.bidWeight}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${Math.min(100, (bidScore / settings.bidWeight) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">
                        {t.hero.taskWord} ({settings.taskWeight}%)
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {taskScore.toFixed(2)} / {settings.taskWeight}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-violet-600 rounded-full"
                        style={{ width: `${Math.min(100, (taskScore / settings.taskWeight) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-sm pt-2 border-t border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.podium.currentBid}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(ad.currentBid || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.podium.missionPts}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {ad.verifiedMissionPoints || 0} {t.hero.ptsUnit}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 inline-flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> {t.dashboard.views}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {ad.viewsCount || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 inline-flex items-center gap-1.5">
                    <MousePointerClick className="w-3.5 h-3.5" /> {t.dashboard.clicks}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {ad.clicksCount || 0}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="text-xs text-slate-500 mb-1">{t.hero.remainingTime}</div>
                <CountdownTimer endsAt={activeAuction?.endsAt} />
                {firebaseUser && ad.ownerId === firebaseUser.uid && (
                  <Link
                    href="/auction"
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    <TrendingUp className="w-4 h-4" />
                    {t.auction.placeBid}
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-lg"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Report Advertisement</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              >
                <option value="Misleading information">Misleading information</option>
                <option value="Prohibited content">Prohibited content</option>
                <option value="Unsafe or broken link">Unsafe or broken link</option>
                <option value="Suspected fraud">Suspected fraud</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Details</label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            {reportStatus && <p className="text-xs font-medium text-blue-700">{reportStatus}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
}
