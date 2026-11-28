import {
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  getDoc,
  addDoc,
  collection,
  writeBatch,
  increment,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  calculateBidScore,
  calculateTaskScore,
  calculateTotalScore,
  DEFAULT_RANKING_SETTINGS,
} from './ranking';
import { formatCurrency, getPeriodKey } from './i18n';
import type {
  AdminSettings,
  Advertisement,
  AuctionRound,
  Bid,
  Category,
  DepositMethod,
  DepositRequest,
  LanguageCode,
  Mission,
  UserProfile,
  Wallet,
} from './types';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function ensureUserProfileAndWallet(
  fbUser: FirebaseUser,
  overrides?: {
    displayName?: string;
    businessName?: string;
    ageConfirmed18Plus?: boolean;
    language?: LanguageCode;
  }
): Promise<void> {
  const userRef = doc(db, 'users', fbUser.uid);
  const walletRef = doc(db, 'wallets', fbUser.uid);

  try {
    const [userSnap, walletSnap] = await Promise.all([getDoc(userRef), getDoc(walletRef)]);

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: fbUser.uid,
        email: fbUser.email || 'user@adrace.app',
        displayName:
          overrides?.displayName?.trim() ||
          fbUser.displayName ||
          (fbUser.email ? fbUser.email.split('@')[0] : 'Advertiser'),
        businessName: overrides?.businessName?.trim() || '',
        phone: '',
        bio: '',
        role: 'user',
        status: 'active',
        ageConfirmed18Plus: Boolean(overrides?.ageConfirmed18Plus ?? false),
        emailVerified: fbUser.emailVerified,
        totalMissionPoints: 0,
        dailyMissionPoints: 0,
        dailyPointsResetDate: todayKey(),
        language: overrides?.language || 'uz',
        currency: 'USD',
        emailNotifications: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (fbUser.emailVerified && userSnap.data()?.emailVerified !== true) {
      await updateDoc(userRef, {
        emailVerified: true,
        updatedAt: serverTimestamp(),
      });
    }

    if (!walletSnap.exists()) {
      await setDoc(walletRef, {
        userId: fbUser.uid,
        availableBalance: 0,
        reservedBalance: 0,
        currency: 'USD',
        totalDeposited: 0,
        totalSpent: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
  }
}

export async function placeAtomicBid(params: {
  userId: string;
  userName: string;
  adId: string;
  auctionId: string;
  newBidAmount: number;
  maxAutoBid?: number;
  previousLeadingBidId?: string;
  settings?: AdminSettings;
}): Promise<void> {
  const { userId, userName, adId, auctionId, newBidAmount, maxAutoBid, previousLeadingBidId } = params;
  const settings = params.settings ?? DEFAULT_RANKING_SETTINGS;

  const auctionRef = doc(db, 'auctions', auctionId);
  const adRef = doc(db, 'advertisements', adId);
  const walletRef = doc(db, 'wallets', userId);
  const userRef = doc(db, 'users', userId);
  const bidId = makeId('bid');
  const bidRef = doc(db, 'bids', bidId);
  const txId = makeId('tx');
  const txRef = doc(db, 'transactions', txId);

  try {
    await runTransaction(db, async (tx) => {
      const [auctionSnap, adSnap, walletSnap, userSnap] = await Promise.all([
        tx.get(auctionRef),
        tx.get(adRef),
        tx.get(walletRef),
        tx.get(userRef),
      ]);

      if (!auctionSnap.exists()) throw new Error('Active auction round not found.');
      if (!adSnap.exists()) throw new Error('Advertisement not found.');
      if (!walletSnap.exists()) throw new Error('Wallet not found.');
      if (!userSnap.exists()) throw new Error('User profile not found.');

      const auction = auctionSnap.data() as AuctionRound;
      const ad = adSnap.data() as Advertisement;
      const wallet = walletSnap.data() as Wallet;
      const user = userSnap.data() as UserProfile;

      if (user.status === 'suspended') {
        throw new Error('Your account is suspended.');
      }
      if (!user.ageConfirmed18Plus) {
        throw new Error('You must confirm 18+ eligibility in Profile settings before bidding.');
      }
      if (ad.ownerId !== userId) {
        throw new Error('You can only place bids on your own approved advertisements.');
      }
      if (ad.status !== 'approved') {
        throw new Error('Only approved advertisements can participate in the live auction.');
      }
      if (auction.status !== 'active') {
        throw new Error('This auction round is not currently active.');
      }

      const minRequired = (auction.highestBid || 0) + (auction.minBidIncrement || 5);
      if (newBidAmount < minRequired) {
        throw new Error(`Minimum required bid is ${formatCurrency(minRequired)}.`);
      }

      const delta = Math.round((newBidAmount - (ad.currentBid || 0)) * 100) / 100;
      if (delta <= 0) {
        throw new Error('New bid must exceed your current bid.');
      }
      if (wallet.availableBalance < delta) {
        throw new Error('Insufficient USD wallet balance. Please deposit USDT (TRC20) first.');
      }

      const newBidScore = calculateBidScore(newBidAmount, newBidAmount, settings.bidWeight);
      const taskScore = calculateTaskScore(
        ad.verifiedMissionPoints || 0,
        settings.maxTaskPointsForFullScore,
        settings.taskWeight
      );
      const totalScore = calculateTotalScore(newBidScore, taskScore);

      tx.update(walletRef, {
        availableBalance: Math.round((wallet.availableBalance - delta) * 100) / 100,
        reservedBalance: Math.round((wallet.reservedBalance + delta) * 100) / 100,
        updatedAt: serverTimestamp(),
      });

      const adUpdate: Record<string, unknown> = {
        currentBid: newBidAmount,
        bidScore: newBidScore,
        taskScore,
        totalScore,
        scoreAchievedAt: serverTimestamp(),
        auctionRoundId: auctionId,
        updatedAt: serverTimestamp(),
      };
      if (typeof maxAutoBid === 'number' && maxAutoBid >= newBidAmount) {
        adUpdate.maxAutoBid = maxAutoBid;
      }
      tx.update(adRef, adUpdate);

      tx.update(auctionRef, {
        highestBid: newBidAmount,
        highestBidderAdId: adId,
        highestBidderId: userId,
        bidCount: (auction.bidCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      tx.set(bidRef, {
        id: bidId,
        auctionId,
        adId,
        adTitle: ad.title,
        bidderId: userId,
        bidderName: userName || ad.businessName,
        amount: newBidAmount,
        previousBid: ad.currentBid || 0,
        status: 'active',
        isSimulated: false,
        createdAt: serverTimestamp(),
      });

      tx.set(txRef, {
        id: txId,
        userId,
        type: 'bid_reserve',
        amount: delta,
        currency: 'USD',
        status: 'completed',
        provider: 'internal',
        idempotencyKey: bidId,
        referenceId: adId,
        description: `Auction reserve for "${ad.title}"`,
        isDemo: false,
        createdAt: serverTimestamp(),
      });

      if (previousLeadingBidId) {
        const prevBidRef = doc(db, 'bids', previousLeadingBidId);
        tx.update(prevBidRef, { status: 'outbid' });
      }

      if (auction.highestBidderId && auction.highestBidderId !== userId) {
        const notifId = makeId('notif');
        tx.set(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: auction.highestBidderId,
          type: 'outbid',
          title: 'Outbid alert',
          message: `"${ad.title}" placed a higher bid of ${formatCurrency(newBidAmount)}.`,
          link: '/auction',
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `auctions/${auctionId}`);
  }
}

export async function claimMissionReward(params: {
  userId: string;
  userEmail: string;
  mission: Mission;
  adId?: string;
  highestBidInRound: number;
  settings?: AdminSettings;
}): Promise<void> {
  const { userId, userEmail, mission, adId, highestBidInRound } = params;
  const settings = params.settings ?? DEFAULT_RANKING_SETTINGS;
  const periodKey = getPeriodKey(mission.type);
  const completionId = `${userId}_${mission.id}_${periodKey}`;

  const completionRef = doc(db, 'mission_completions', completionId);
  const userRef = doc(db, 'users', userId);
  const adRef = adId ? doc(db, 'advertisements', adId) : null;
  const notifId = makeId('notif');
  const logId = makeId('log');

  try {
    await runTransaction(db, async (tx) => {
      const [compSnap, userSnap, adSnap] = await Promise.all([
        tx.get(completionRef),
        tx.get(userRef),
        adRef ? tx.get(adRef) : Promise.resolve(null),
      ]);

      if (compSnap.exists()) {
        throw new Error('Mission reward already claimed for this period.');
      }
      if (!userSnap.exists()) {
        throw new Error('User profile not found.');
      }

      const user = userSnap.data() as UserProfile;
      const today = todayKey();
      const currentDaily = user.dailyPointsResetDate === today ? user.dailyMissionPoints || 0 : 0;

      if (currentDaily + mission.rewardPoints > settings.dailyMissionPointsCap) {
        throw new Error(
          `Daily cap reached (${settings.dailyMissionPointsCap} pts). Come back tomorrow.`
        );
      }

      tx.update(userRef, {
        totalMissionPoints: (user.totalMissionPoints || 0) + mission.rewardPoints,
        dailyMissionPoints: currentDaily + mission.rewardPoints,
        dailyPointsResetDate: today,
        updatedAt: serverTimestamp(),
      });

      if (adRef && adSnap && adSnap.exists()) {
        const ad = adSnap.data() as Advertisement;
        if (ad.ownerId !== userId) {
          throw new Error('You can only award mission points to your own advertisement.');
        }
        const nextPoints = (ad.verifiedMissionPoints || 0) + mission.rewardPoints;
        const bidScore = calculateBidScore(
          ad.currentBid || 0,
          Math.max(highestBidInRound, ad.currentBid || 0),
          settings.bidWeight
        );
        const taskScore = calculateTaskScore(
          nextPoints,
          settings.maxTaskPointsForFullScore,
          settings.taskWeight
        );
        const totalScore = calculateTotalScore(bidScore, taskScore);

        tx.update(adRef, {
          verifiedMissionPoints: nextPoints,
          taskScore,
          totalScore,
          scoreAchievedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(completionRef, {
        id: completionId,
        userId,
        missionId: mission.id,
        missionTitle: mission.title,
        adId: adId || '',
        periodKey,
        pointsAwarded: mission.rewardPoints,
        status: 'verified',
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'notifications', notifId), {
        id: notifId,
        userId,
        type: 'mission_completed',
        title: 'Mission reward granted',
        message: `"${mission.title}" completed: +${mission.rewardPoints} pts added.`,
        link: '/missions',
        read: false,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'audit_logs', logId), {
        id: logId,
        actorId: userId,
        actorEmail: userEmail,
        action: 'MISSION_REWARD_CLAIMED',
        targetType: 'mission',
        targetId: mission.id,
        details: `${mission.title} (+${mission.rewardPoints} pts)`,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `mission_completions/${completionId}`);
  }
}

export async function submitTrc20DepositRequest(params: {
  userId: string;
  userEmail: string;
  method: DepositMethod;
  amountUsd: number;
  txHash?: string;
  bybitOrderOrUid?: string;
  destinationAddress?: string;
}): Promise<{
  requestId: string;
  onChainVerified: boolean;
  onChainAmountUsd?: number;
  verificationNote: string;
}> {
  const { userId, userEmail, method, amountUsd, txHash, bybitOrderOrUid, destinationAddress } =
    params;

  const cleanHash = (txHash || '').trim().toLowerCase();
  const cleanBybitRef = (bybitOrderOrUid || '').trim();

  const requestId =
    method === 'bybit_trc20' && /^[a-f0-9]{64}$/.test(cleanHash)
      ? `trc20_${cleanHash}`
      : makeId('bybituid');

  // Replay protection: check if this exact TxID was already submitted
  if (method === 'bybit_trc20') {
    const existingSnap = await getDoc(doc(db, 'deposit_requests', requestId));
    if (existingSnap.exists()) {
      throw new Error('This TRON TxID has already been submitted.');
    }
  }

  // Server-side TronGrid on-chain verification
  const verifyRes = await fetch('/api/payments/trc20/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      method,
      txHash: cleanHash,
      bybitOrderOrUid: cleanBybitRef,
      expectedAmountUsd: amountUsd,
      destinationAddress,
    }),
  });

  const verifyData = (await verifyRes.json()) as {
    error?: string;
    onChainVerified?: boolean;
    onChainAmountUsd?: number;
    onChainSender?: string;
    verificationNote?: string;
  };

  if (!verifyRes.ok) {
    throw new Error(verifyData.error || 'TRON TRC20 verification failed.');
  }

  const verifiedAmount =
    verifyData.onChainVerified && typeof verifyData.onChainAmountUsd === 'number'
      ? verifyData.onChainAmountUsd
      : Math.round(amountUsd * 100) / 100;

  try {
    await setDoc(doc(db, 'deposit_requests', requestId), {
      id: requestId,
      userId,
      userEmail,
      method,
      amountUsd: verifiedAmount,
      txHash: cleanHash,
      bybitOrderOrUid: cleanBybitRef,
      destinationAddress: destinationAddress || '',
      onChainVerified: Boolean(verifyData.onChainVerified),
      onChainAmountUsd: verifyData.onChainAmountUsd ?? 0,
      onChainSender: verifyData.onChainSender || '',
      verificationNote: verifyData.verificationNote || 'Submitted for admin confirmation.',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const notifId = makeId('notif');
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      userId,
      type: 'payment_attention',
      title: verifyData.onChainVerified
        ? 'USDT (TRC20) verified on-chain'
        : 'Deposit request submitted',
      message: verifyData.onChainVerified
        ? `${formatCurrency(verifiedAmount)} USDT confirmed on TRON. Awaiting final wallet credit approval.`
        : `${formatCurrency(verifiedAmount)} deposit submitted for confirmation.`,
      link: '/wallet',
      read: false,
      createdAt: serverTimestamp(),
    });

    return {
      requestId,
      onChainVerified: Boolean(verifyData.onChainVerified),
      onChainAmountUsd: verifyData.onChainAmountUsd,
      verificationNote: verifyData.verificationNote || '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `deposit_requests/${requestId}`);
  }
}

export async function adminProcessDepositRequest(params: {
  adminUid: string;
  adminEmail: string;
  request: DepositRequest;
  decision: 'approved' | 'rejected';
  note?: string;
}): Promise<void> {
  const { adminUid, adminEmail, request, decision, note } = params;
  const reqRef = doc(db, 'deposit_requests', request.id);
  const walletRef = doc(db, 'wallets', request.userId);

  try {
    await runTransaction(db, async (tx) => {
      const [reqSnap, walletSnap] = await Promise.all([tx.get(reqRef), tx.get(walletRef)]);
      if (!reqSnap.exists()) throw new Error('Deposit request not found.');
      const current = reqSnap.data() as DepositRequest;
      if (current.status !== 'pending') {
        throw new Error('This deposit request has already been processed.');
      }

      const creditUsd =
        current.onChainVerified && current.onChainAmountUsd && current.onChainAmountUsd > 0
          ? current.onChainAmountUsd
          : current.amountUsd;

      tx.update(reqRef, {
        status: decision,
        verificationNote: note || current.verificationNote || '',
        updatedAt: serverTimestamp(),
      });

      if (decision === 'approved') {
        if (!walletSnap.exists()) {
          tx.set(walletRef, {
            userId: request.userId,
            availableBalance: creditUsd,
            reservedBalance: 0,
            currency: 'USD',
            totalDeposited: creditUsd,
            totalSpent: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const w = walletSnap.data() as Wallet;
          tx.update(walletRef, {
            availableBalance: Math.round(((w.availableBalance || 0) + creditUsd) * 100) / 100,
            totalDeposited: Math.round(((w.totalDeposited || 0) + creditUsd) * 100) / 100,
            currency: 'USD',
            updatedAt: serverTimestamp(),
          });
        }

        const txId = makeId('tx');
        tx.set(doc(db, 'transactions', txId), {
          id: txId,
          userId: request.userId,
          type: 'deposit',
          amount: creditUsd,
          currency: 'USD',
          status: 'completed',
          provider: request.method,
          idempotencyKey: request.id,
          referenceId: request.txHash || request.bybitOrderOrUid || request.id,
          description:
            request.method === 'bybit_trc20'
              ? `Bybit TRON TRC20 deposit (${(request.txHash || '').slice(0, 10)}...)`
              : `Bybit Internal UID deposit (${request.bybitOrderOrUid || ''})`,
          isDemo: false,
          createdAt: serverTimestamp(),
        });

        const notifId = makeId('notif');
        tx.set(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: request.userId,
          type: 'payment_success',
          title: 'USDT Deposit Credited',
          message: `${formatCurrency(creditUsd)} has been added to your available USD wallet.`,
          link: '/wallet',
          read: false,
          createdAt: serverTimestamp(),
        });
      } else {
        const notifId = makeId('notif');
        tx.set(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: request.userId,
          type: 'payment_attention',
          title: 'Deposit Request Rejected',
          message: note || 'Deposit could not be confirmed. Check TxID/UID and try again.',
          link: '/wallet',
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      const logId = makeId('log');
      tx.set(doc(db, 'audit_logs', logId), {
        id: logId,
        actorId: adminUid,
        actorEmail: adminEmail,
        action: `DEPOSIT_${decision.toUpperCase()}`,
        targetType: 'deposit_request',
        targetId: request.id,
        details: `${request.method} · ${formatCurrency(creditUsd)} · ${request.userEmail || request.userId}`,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `deposit_requests/${request.id}`);
  }
}

export async function recordAdEngagement(
  adId: string,
  field: 'viewsCount' | 'clicksCount'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'advertisements', adId), {
      [field]: increment(1),
    });
  } catch {
    // Non-blocking for anonymous/visitor views
  }
}

export async function submitAbuseReport(params: {
  adId: string;
  adTitle: string;
  reporterId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const reportId = makeId('rep');
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      adId: params.adId,
      adTitle: params.adTitle,
      reporterId: params.reporterId,
      reason: params.reason,
      details: params.details,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }
}

// ─── Admin Actions ────────────────────────────────────────────────────────────

export async function adminModerateAd(params: {
  adminUid: string;
  adminEmail: string;
  ad: Advertisement;
  decision: 'approved' | 'rejected' | 'suspended';
  reason?: string;
}): Promise<void> {
  const { adminUid, adminEmail, ad, decision, reason } = params;
  const batch = writeBatch(db);

  batch.update(doc(db, 'advertisements', ad.id), {
    status: decision,
    verified: decision === 'approved',
    rejectionReason: reason || '',
    updatedAt: serverTimestamp(),
  });

  const notifId = makeId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    id: notifId,
    userId: ad.ownerId,
    type: decision === 'approved' ? 'ad_approved' : 'ad_rejected',
    title:
      decision === 'approved'
        ? 'Advertisement Approved'
        : decision === 'rejected'
          ? 'Advertisement Rejected'
          : 'Advertisement Suspended',
    message:
      decision === 'approved'
        ? `"${ad.title}" is now live on the global leaderboard and eligible for bidding.`
        : `"${ad.title}" status updated to ${decision}. Reason: ${reason || 'Policy check'}.`,
    link: `/ads/${ad.id}`,
    read: false,
    createdAt: serverTimestamp(),
  });

  const logId = makeId('log');
  batch.set(doc(db, 'audit_logs', logId), {
    id: logId,
    actorId: adminUid,
    actorEmail: adminEmail,
    action: `AD_${decision.toUpperCase()}`,
    targetType: 'advertisement',
    targetId: ad.id,
    details: reason || ad.title,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `advertisements/${ad.id}`);
  }
}

export async function adminToggleUserStatus(params: {
  adminUid: string;
  adminEmail: string;
  targetUser: UserProfile;
  nextStatus: 'active' | 'suspended';
}): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', params.targetUser.uid), {
    status: params.nextStatus,
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'audit_logs', logId), {
    id: logId,
    actorId: params.adminUid,
    actorEmail: params.adminEmail,
    action: `USER_${params.nextStatus.toUpperCase()}`,
    targetType: 'user',
    targetId: params.targetUser.uid,
    details: params.targetUser.email,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUser.uid}`);
  }
}

export async function adminSettleAuctionRound(params: {
  adminUid: string;
  adminEmail: string;
  auction: AuctionRound;
  competingAds: Advertisement[];
  activeBids: Bid[];
  startNextRound: boolean;
}): Promise<void> {
  const { adminUid, adminEmail, auction, competingAds, activeBids, startNextRound } = params;

  try {
    await runTransaction(db, async (tx) => {
      const losingAds = competingAds.filter(
        (ad) => (ad.currentBid || 0) > 0 && ad.id !== auction.highestBidderAdId
      );
      const uniqueLosingOwners = Array.from(new Set(losingAds.map((a) => a.ownerId)));
      const walletRefs = uniqueLosingOwners.map((uid) => doc(db, 'wallets', uid));
      const walletSnaps = await Promise.all(walletRefs.map((ref) => tx.get(ref)));

      const winnerWalletRef = auction.highestBidderId
        ? doc(db, 'wallets', auction.highestBidderId)
        : null;
      const winnerWalletSnap = winnerWalletRef ? await tx.get(winnerWalletRef) : null;

      tx.update(doc(db, 'auctions', auction.id), {
        status: 'ended',
        winningAdId: auction.highestBidderAdId || '',
        winningBid: auction.highestBid || 0,
        updatedAt: serverTimestamp(),
      });

      if (winnerWalletSnap && winnerWalletSnap.exists() && auction.highestBidderAdId) {
        const w = winnerWalletSnap.data() as Wallet;
        const winAd = competingAds.find((a) => a.id === auction.highestBidderAdId);
        const amount = winAd?.currentBid || auction.highestBid || 0;
        if (amount > 0) {
          const releaseAmt = Math.min(w.reservedBalance || 0, amount);
          tx.update(winnerWalletRef!, {
            reservedBalance: Math.max(0, Math.round(((w.reservedBalance || 0) - releaseAmt) * 100) / 100),
            totalSpent: Math.round(((w.totalSpent || 0) + releaseAmt) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
          const txId = makeId('tx');
          tx.set(doc(db, 'transactions', txId), {
            id: txId,
            userId: auction.highestBidderId!,
            type: 'auction_settlement',
            amount: releaseAmt,
            currency: 'USD',
            status: 'completed',
            provider: 'internal',
            idempotencyKey: `settle_${auction.id}`,
            referenceId: auction.highestBidderAdId,
            description: `Auction winner settlement (${auction.title})`,
            isDemo: false,
            createdAt: serverTimestamp(),
          });
          const nId = makeId('notif');
          tx.set(doc(db, 'notifications', nId), {
            id: nId,
            userId: auction.highestBidderId!,
            type: 'auction_ended',
            title: 'Auction Round Won!',
            message: `${auction.title} concluded and your winning bid was settled.`,
            link: '/dashboard',
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      }

      walletSnaps.forEach((snap, idx) => {
        if (!snap.exists()) return;
        const uid = uniqueLosingOwners[idx];
        const w = snap.data() as Wallet;
        const totalLostBid = losingAds
          .filter((a) => a.ownerId === uid)
          .reduce((sum, a) => sum + (a.currentBid || 0), 0);
        const releaseAmt = Math.min(w.reservedBalance || 0, totalLostBid);
        if (releaseAmt > 0) {
          tx.update(walletRefs[idx], {
            availableBalance: Math.round(((w.availableBalance || 0) + releaseAmt) * 100) / 100,
            reservedBalance: Math.max(0, Math.round(((w.reservedBalance || 0) - releaseAmt) * 100) / 100),
            updatedAt: serverTimestamp(),
          });
          const txId = makeId('tx');
          tx.set(doc(db, 'transactions', txId), {
            id: txId,
            userId: uid,
            type: 'bid_release',
            amount: releaseAmt,
            currency: 'USD',
            status: 'completed',
            provider: 'internal',
            idempotencyKey: `release_${auction.id}_${uid}`,
            referenceId: auction.id,
            description: `Reserved funds released after ${auction.title}`,
            isDemo: false,
            createdAt: serverTimestamp(),
          });
        }
      });

      for (const ad of competingAds) {
        if ((ad.currentBid || 0) > 0) {
          tx.update(doc(db, 'advertisements', ad.id), {
            currentBid: 0,
            bidScore: 0,
            totalScore: ad.taskScore || 0,
            updatedAt: serverTimestamp(),
          });
        }
      }

      for (const b of activeBids) {
        if (b.auctionId === auction.id && b.status === 'active') {
          tx.update(doc(db, 'bids', b.id), {
            status: b.adId === auction.highestBidderAdId ? 'won' : 'refunded',
          });
        }
      }

      if (startNextRound) {
        const nextNum = (auction.roundNumber || 1) + 1;
        const nextId = `round_${nextNum}_${Date.now().toString(36)}`;
        const startsAt = new Date();
        const endsAt = new Date(Date.now() + (auction.durationHours || 24) * 3600 * 1000);
        tx.set(doc(db, 'auctions', nextId), {
          id: nextId,
          roundNumber: nextNum,
          title: `Global ${auction.durationHours || 24}h Auction Round #${nextNum}`,
          status: 'active',
          durationHours: auction.durationHours || 24,
          minBidIncrement: auction.minBidIncrement || 5,
          highestBid: 0,
          highestBidderAdId: '',
          highestBidderId: '',
          bidCount: 0,
          autoRestart: auction.autoRestart,
          isDemo: false,
          startsAt,
          endsAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const logId = makeId('log');
      tx.set(doc(db, 'audit_logs', logId), {
        id: logId,
        actorId: adminUid,
        actorEmail: adminEmail,
        action: 'AUCTION_SETTLED',
        targetType: 'auction',
        targetId: auction.id,
        details: `Winner: ${auction.highestBidderAdId || 'none'}, Amount: $${auction.highestBid || 0}`,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `auctions/${auction.id}`);
  }
}

export async function adminSaveSettings(
  adminUid: string,
  adminEmail: string,
  settings: AdminSettings
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'admin_settings', 'global'), {
    ...settings,
    id: 'global',
    defaultCurrency: 'USD',
    supportedCurrencies: ['USD'],
    paymentProviders: ['bybit_trc20', 'bybit_uid'],
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'audit_logs', logId), {
    id: logId,
    actorId: adminUid,
    actorEmail: adminEmail,
    action: 'UPDATE_ADMIN_SETTINGS',
    targetType: 'admin_settings',
    targetId: 'global',
    details: `Weights: ${settings.bidWeight}/${settings.taskWeight}, Min increment: $${settings.minBidIncrement}`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'admin_settings/global');
  }
}

export async function adminIssueRefund(params: {
  adminUid: string;
  adminEmail: string;
  userId: string;
  amount: number;
  reason: string;
}): Promise<void> {
  const { adminUid, adminEmail, userId, amount, reason } = params;
  try {
    await runTransaction(db, async (tx) => {
      const walletRef = doc(db, 'wallets', userId);
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) throw new Error('User wallet not found.');
      const w = walletSnap.data() as Wallet;

      tx.update(walletRef, {
        availableBalance: Math.round(((w.availableBalance || 0) + amount) * 100) / 100,
        currency: 'USD',
        updatedAt: serverTimestamp(),
      });

      const txId = makeId('tx');
      tx.set(doc(db, 'transactions', txId), {
        id: txId,
        userId,
        type: 'refund',
        amount,
        currency: 'USD',
        status: 'completed',
        provider: 'internal',
        idempotencyKey: txId,
        description: `Admin refund: ${reason}`,
        isDemo: false,
        createdAt: serverTimestamp(),
      });

      const logId = makeId('log');
      tx.set(doc(db, 'audit_logs', logId), {
        id: logId,
        actorId: adminUid,
        actorEmail: adminEmail,
        action: 'ADMIN_REFUND_ISSUED',
        targetType: 'wallet',
        targetId: userId,
        details: `$${amount} USD — ${reason}`,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallets/${userId}`);
  }
}

export async function adminSaveMission(
  adminUid: string,
  adminEmail: string,
  mission: Mission
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'missions', mission.id), {
    ...mission,
    createdAt: mission.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'audit_logs', logId), {
    id: logId,
    actorId: adminUid,
    actorEmail: adminEmail,
    action: 'SAVE_MISSION',
    targetType: 'mission',
    targetId: mission.id,
    details: `${mission.title} (${mission.rewardPoints} pts)`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `missions/${mission.id}`);
  }
}

export async function adminSaveCategory(
  adminUid: string,
  adminEmail: string,
  category: Category
): Promise<void> {
  try {
    await setDoc(doc(db, 'categories', category.id), {
      ...category,
      createdAt: category.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await addDoc(collection(db, 'audit_logs'), {
      id: makeId('log'),
      actorId: adminUid,
      actorEmail: adminEmail,
      action: 'SAVE_CATEGORY',
      targetType: 'category',
      targetId: category.id,
      details: category.nameEn || category.nameUz,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${category.id}`);
  }
}
