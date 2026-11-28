import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type AdStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended';
export type AuctionStatus = 'active' | 'paused' | 'ended' | 'cancelled';
export type MissionType = 'daily' | 'weekly' | 'one_time' | 'special';
export type CurrencyCode = 'USD';
export type LanguageCode = 'uz' | 'en' | 'ru' | 'tr' | 'es';
export type DepositMethod = 'bybit_trc20' | 'bybit_uid';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  businessName?: string;
  phone?: string;
  bio?: string;
  role: UserRole;
  status: UserStatus;
  ageConfirmed18Plus: boolean;
  emailVerified?: boolean;
  totalMissionPoints: number;
  dailyMissionPoints: number;
  dailyPointsResetDate?: string;
  language?: LanguageCode;
  currency?: CurrencyCode;
  emailNotifications?: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Advertisement {
  id: string;
  ownerId: string;
  ownerName?: string;
  title: string;
  businessName: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  logoUrl?: string;
  coverUrl?: string;
  websiteUrl: string;
  socialUrl?: string;
  contactInfo?: string;
  status: AdStatus;
  rejectionReason?: string;
  verified: boolean;
  currentBid: number;
  maxAutoBid?: number;
  verifiedMissionPoints: number;
  bidScore: number;
  taskScore: number;
  totalScore: number;
  scoreAchievedAt?: Timestamp | Date | string;
  auctionRoundId?: string;
  viewsCount: number;
  clicksCount: number;
  isDemo?: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Category {
  id: string;
  nameUz: string;
  nameEn: string;
  nameRu?: string;
  nameTr?: string;
  nameEs?: string;
  descriptionUz?: string;
  sortOrder: number;
  active: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface AuctionRound {
  id: string;
  roundNumber: number;
  title: string;
  status: AuctionStatus;
  durationHours: number;
  minBidIncrement: number;
  highestBid: number;
  highestBidderAdId?: string;
  highestBidderId?: string;
  winningAdId?: string;
  winningBid?: number;
  bidCount: number;
  autoRestart: boolean;
  isDemo?: boolean;
  startsAt: Timestamp | Date | string;
  endsAt: Timestamp | Date | string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Bid {
  id: string;
  auctionId: string;
  adId: string;
  adTitle: string;
  bidderId: string;
  bidderName: string;
  amount: number;
  previousBid: number;
  status: 'active' | 'outbid' | 'won' | 'refunded';
  isSimulated?: boolean;
  createdAt?: Timestamp | Date | string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  type: MissionType;
  rewardPoints: number;
  requirementKey: string;
  dailyLimit?: number;
  active: boolean;
  expiresAt?: Timestamp | Date | string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface MissionCompletion {
  id: string;
  userId: string;
  missionId: string;
  missionTitle: string;
  adId?: string;
  periodKey: string;
  pointsAwarded: number;
  status: 'verified' | 'pending_review' | 'rejected';
  createdAt?: Timestamp | Date | string;
}

export interface Wallet {
  userId: string;
  availableBalance: number;
  reservedBalance: number;
  currency: CurrencyCode | 'UZS';
  totalDeposited: number;
  totalSpent: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface DepositRequest {
  id: string;
  userId: string;
  userEmail?: string;
  method: DepositMethod;
  amountUsd: number;
  txHash?: string;
  bybitOrderOrUid?: string;
  destinationAddress?: string;
  onChainVerified: boolean;
  onChainAmountUsd?: number;
  onChainSender?: string;
  verificationNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'bid_reserve' | 'bid_release' | 'auction_settlement' | 'refund' | 'demo_credit';
  amount: number;
  currency: CurrencyCode | 'UZS';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  provider: 'bybit_trc20' | 'bybit_uid' | 'internal';
  idempotencyKey: string;
  referenceId?: string;
  description: string;
  isDemo: boolean;
  createdAt?: Timestamp | Date | string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type:
    | 'outbid'
    | 'ad_approved'
    | 'ad_rejected'
    | 'mission_completed'
    | 'rank_changed'
    | 'auction_ended'
    | 'payment_success'
    | 'payment_attention';
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt?: Timestamp | Date | string;
}

export interface AbuseReport {
  id: string;
  adId: string;
  adTitle: string;
  reporterId: string;
  reason: string;
  details?: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface AdminSettings {
  id: string;
  bidWeight: number;
  taskWeight: number;
  maxTaskPointsForFullScore: number;
  dailyMissionPointsCap: number;
  defaultAuctionDurationHours: number;
  minBidIncrement: number;
  defaultCurrency: CurrencyCode;
  trc20WalletAddress?: string;
  bybitUid?: string;
  minDepositUsd?: number;
  supportedCurrencies?: string[];
  paymentProviders?: string[];
  platformRulesUz?: string;
  updatedAt?: Timestamp | Date | string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
  createdAt?: Timestamp | Date | string;
}
