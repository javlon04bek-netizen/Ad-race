import type { AdminSettings, Advertisement } from './types';

export const DEFAULT_RANKING_SETTINGS: AdminSettings = {
  id: 'global',
  bidWeight: 50,
  taskWeight: 50,
  maxTaskPointsForFullScore: 1000,
  dailyMissionPointsCap: 500,
  defaultAuctionDurationHours: 24,
  minBidIncrement: 5,
  defaultCurrency: 'USD',
  trc20WalletAddress: '',
  bybitUid: '',
  minDepositUsd: 10,
  supportedCurrencies: ['USD'],
  paymentProviders: ['bybit_trc20', 'bybit_uid'],
  platformRulesUz:
    'AD RACE ranks all approved advertisements transparently using 50% live USD auction bids and 50% verified mission points. Automated traffic, duplicate rewards, and underage bidding are prohibited.',
};

export function toMillis(value: unknown): number {
  if (!value) return Number.MAX_SAFE_INTEGER;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const t = Date.parse(value);
    return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
  }
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const fn = (value as { toMillis: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(value);
  }
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    return ((value as { seconds: number }).seconds ?? 0) * 1000;
  }
  return Number.MAX_SAFE_INTEGER;
}

export function calculateBidScore(
  advertisementBid: number,
  highestValidBidInRound: number,
  bidWeight = 50
): number {
  if (highestValidBidInRound <= 0 || advertisementBid <= 0) return 0;
  const raw = bidWeight * (advertisementBid / highestValidBidInRound);
  return Math.round(Math.min(bidWeight, Math.max(0, raw)) * 100) / 100;
}

export function calculateTaskScore(
  verifiedMissionPoints: number,
  maxTaskPointsForFullScore = 1000,
  taskWeight = 50
): number {
  if (maxTaskPointsForFullScore <= 0 || verifiedMissionPoints <= 0) return 0;
  const ratio = Math.min(verifiedMissionPoints / maxTaskPointsForFullScore, 1);
  return Math.round(taskWeight * ratio * 100) / 100;
}

export function calculateTotalScore(bidScore: number, taskScore: number): number {
  return Math.round((bidScore + taskScore) * 100) / 100;
}

export interface RankedAdvertisement extends Advertisement {
  rank: number;
  computedBidScore: number;
  computedTaskScore: number;
  computedTotalScore: number;
}

export function rankAdvertisements(
  ads: Advertisement[],
  highestValidBidInRound: number,
  settings: Partial<AdminSettings> = DEFAULT_RANKING_SETTINGS
): RankedAdvertisement[] {
  const bidWeight = settings.bidWeight ?? 50;
  const taskWeight = settings.taskWeight ?? 50;
  const maxPoints = settings.maxTaskPointsForFullScore ?? 1000;

  const effectiveHighestBid = Math.max(
    highestValidBidInRound,
    ...ads.map((a) => a.currentBid || 0),
    0
  );

  const scored = ads.map((ad) => {
    const computedBidScore = calculateBidScore(ad.currentBid || 0, effectiveHighestBid, bidWeight);
    const computedTaskScore = calculateTaskScore(
      ad.verifiedMissionPoints || 0,
      maxPoints,
      taskWeight
    );
    const computedTotalScore = calculateTotalScore(computedBidScore, computedTaskScore);
    return {
      ...ad,
      computedBidScore,
      computedTaskScore,
      computedTotalScore,
      rank: 0,
    };
  });

  scored.sort((a, b) => {
    if (b.computedTotalScore !== a.computedTotalScore) {
      return b.computedTotalScore - a.computedTotalScore;
    }
    if ((b.currentBid || 0) !== (a.currentBid || 0)) {
      return (b.currentBid || 0) - (a.currentBid || 0);
    }
    return toMillis(a.scoreAchievedAt ?? a.updatedAt) - toMillis(b.scoreAchievedAt ?? b.updatedAt);
  });

  return scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
