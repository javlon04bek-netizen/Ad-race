'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Clock, Lock, Sparkles } from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { claimMissionReward } from '@/lib/firestore-actions';
import { getLocalizedMissionText, getPeriodKey, isSafeHttpUrl } from '@/lib/i18n';
import type { Mission, MissionType } from '@/lib/types';

export default function MissionsPage() {
  const {
    firebaseUser,
    userProfile,
    missions,
    myAds,
    myCompletions,
    activeAuction,
    settings,
    lang,
    t,
  } = useMarketplace();

  const [filterType, setFilterType] = useState<'all' | MissionType>('all');
  const [selectedAdId, setSelectedAdId] = useState('');
  const [claimingId, setClaimingId] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const targetAdId = selectedAdId || myAds[0]?.id || '';
  const targetAd = myAds.find((a) => a.id === targetAdId);

  const checkEligibility = (mission: Mission): { eligible: boolean; href: string } => {
    if (!firebaseUser) {
      return { eligible: false, href: '/auth?next=/missions' };
    }
    switch (mission.requirementKey) {
      case 'complete_profile':
        return {
          eligible: Boolean(userProfile?.businessName && userProfile?.phone),
          href: '/profile',
        };
      case 'verify_account':
        return {
          eligible: Boolean(firebaseUser.emailVerified && userProfile?.ageConfirmed18Plus),
          href: '/profile',
        };
      case 'submit_ad':
        return {
          eligible: myAds.some((a) => a.status === 'pending_review' || a.status === 'approved'),
          href: '/my-ads/new',
        };
      case 'upload_logo':
        return {
          eligible: myAds.some((a) => Boolean(a.logoUrl || a.coverUrl)),
          href: '/my-ads/new',
        };
      case 'detailed_description':
        return {
          eligible: myAds.some((a) => (a.description || '').trim().length >= 80),
          href: '/my-ads',
        };
      case 'valid_website':
        return {
          eligible: myAds.some((a) => isSafeHttpUrl(a.websiteUrl)),
          href: '/my-ads',
        };
      case 'complete_promo_setup':
        return {
          eligible: myAds.some((a) => Boolean(a.socialUrl && a.contactInfo)),
          href: '/my-ads',
        };
      default:
        return {
          eligible: myAds.length > 0,
          href: '/my-ads/new',
        };
    }
  };

  const isCompletedForPeriod = (mission: Mission): boolean => {
    const pk = getPeriodKey(mission.type);
    return myCompletions.some((c) => c.missionId === mission.id && c.periodKey === pk);
  };

  const filteredMissions = useMemo(() => {
    return missions.filter((m) => m.active && (filterType === 'all' || m.type === filterType));
  }, [missions, filterType]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyEarned =
    userProfile?.dailyPointsResetDate === todayKey ? userProfile?.dailyMissionPoints || 0 : 0;

  const handleClaim = async (mission: Mission) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setFeedback({ type: 'err', text: t.profile.emailUnverified });
      return;
    }
    setClaimingId(mission.id);
    setFeedback(null);
    try {
      await claimMissionReward({
        userId: firebaseUser.uid,
        userEmail: firebaseUser.email || '',
        mission,
        adId: targetAd?.id,
        highestBidInRound: activeAuction?.highestBid || 0,
        settings,
      });
      const loc = getLocalizedMissionText(
        mission.requirementKey,
        mission.title,
        mission.description,
        lang
      );
      setFeedback({
        type: 'ok',
        text: `"${loc.title}" — +${mission.rewardPoints} ${t.hero.ptsUnit}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Mission claim failed.',
      });
    } finally {
      setClaimingId('');
    }
  };

  const missionTypeLabels: Record<MissionType, string> = {
    daily: t.missions.daily,
    weekly: t.missions.weekly,
    one_time: t.missions.one_time,
    special: t.missions.special,
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header & Daily Cap Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {t.missions.title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                {t.missions.subtitle} {settings.taskWeight}%.
              </p>
            </div>

            <div className="w-full lg:w-80 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-700">{t.missions.dailyCap}</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {dailyEarned} / {settings.dailyMissionPointsCap} {t.hero.ptsUnit}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-violet-600 rounded-full"
                  style={{
                    width: `${Math.min(100, (dailyEarned / settings.dailyMissionPointsCap) * 100)}%`,
                  }}
                />
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {t.missions.totalEarned}: {userProfile?.totalMissionPoints || 0} {t.hero.ptsUnit}
              </div>
            </div>
          </div>

          {firebaseUser && myAds.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="text-xs font-semibold text-slate-700 shrink-0">
                {t.missions.targetAd}:
              </label>
              <select
                value={targetAdId}
                onChange={(e) => setSelectedAdId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white max-w-md"
              >
                {myAds.map((ad) => (
                  <option key={ad.id} value={ad.id}>
                    {ad.title} ({ad.verifiedMissionPoints || 0} {t.hero.ptsUnit})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-xl border p-4 text-sm font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
          {(
            [
              ['all', t.missions.all],
              ['daily', t.missions.daily],
              ['weekly', t.missions.weekly],
              ['one_time', t.missions.one_time],
              ['special', t.missions.special],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filterType === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Mission Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMissions.map((mission) => {
            const completed = isCompletedForPeriod(mission);
            const status = checkEligibility(mission);
            const progressPct = completed ? 100 : status.eligible ? 100 : 35;
            const loc = getLocalizedMissionText(
              mission.requirementKey,
              mission.title,
              mission.description,
              lang
            );

            return (
              <article
                key={mission.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-3">
                    <span className="font-semibold text-blue-700">
                      {missionTypeLabels[mission.type] || mission.type}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      +{mission.rewardPoints} {t.hero.ptsUnit}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                    {loc.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{loc.description}</p>

                  <div className="mt-5">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-500">
                        {completed ? t.missions.claimed : status.eligible ? '100%' : t.missions.goComplete}
                      </span>
                      <span className="font-mono tabular-nums text-slate-700">{progressPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          completed
                            ? 'bg-emerald-600'
                            : status.eligible
                              ? 'bg-blue-600'
                              : 'bg-slate-300'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {missionTypeLabels[mission.type]}
                  </span>

                  {completed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      {t.missions.claimed}
                    </span>
                  ) : status.eligible ? (
                    <button
                      type="button"
                      disabled={claimingId === mission.id}
                      onClick={() => handleClaim(mission)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-violet-700 disabled:opacity-50"
                    >
                      <Award className="w-3.5 h-3.5" />
                      {claimingId === mission.id ? t.missions.claiming : t.missions.claimBtn}
                    </button>
                  ) : (
                    <Link
                      href={status.href}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {!firebaseUser ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {t.missions.goComplete}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
