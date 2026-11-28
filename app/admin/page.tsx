'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Award,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Gavel,
  LayoutGrid,
  Settings,
  Shield,
  Users,
  Wallet as WalletIcon,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import {
  adminIssueRefund,
  adminModerateAd,
  adminProcessDepositRequest,
  adminSaveCategory,
  adminSaveMission,
  adminSaveSettings,
  adminSettleAuctionRound,
  adminToggleUserStatus,
} from '@/lib/firestore-actions';
import { initializeProductionMarketplaceData } from '@/lib/seed-data';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { formatCurrency, formatTimeAgo } from '@/lib/i18n';
import type {
  AbuseReport,
  AdminSettings,
  Advertisement,
  AuctionRound,
  AuditLog,
  Bid,
  DepositRequest,
  Mission,
  MissionType,
  Transaction,
  UserProfile,
} from '@/lib/types';

type AdminTab =
  | 'overview'
  | 'users'
  | 'ads'
  | 'auctions'
  | 'missions'
  | 'finance'
  | 'settings';

export default function AdminDashboardPage() {
  const {
    firebaseUser,
    authReady,
    isAdmin,
    settings,
    categories,
    missions,
    auctions,
    recentBids,
    lang,
    t,
  } = useMarketplace();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allAds, setAllAds] = useState<Advertisement[]>([]);
  const [allDepositRequests, setAllDepositRequests] = useState<DepositRequest[]>([]);
  const [allTx, setAllTx] = useState<Transaction[]>([]);
  const [allReports, setAllReports] = useState<AbuseReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [statusBanner, setStatusBanner] = useState('');
  const [busy, setBusy] = useState(false);

  const [settingsDraft, setSettingsDraft] = useState<AdminSettings | null>(null);
  const settingsForm = settingsDraft ?? settings;
  const setSettingsForm = (next: AdminSettings) => setSettingsDraft(next);

  const [newRoundHours, setNewRoundHours] = useState(24);
  const [newRoundIncrement, setNewRoundIncrement] = useState(5);

  const [missionTitle, setMissionTitle] = useState('');
  const [missionDesc, setMissionDesc] = useState('');
  const [missionType, setMissionType] = useState<MissionType>('daily');
  const [missionPoints, setMissionPoints] = useState(100);
  const [missionKey, setMissionKey] = useState('complete_profile');

  const [catNameUz, setCatNameUz] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameRu, setCatNameRu] = useState('');

  const [refundUserId, setRefundUserId] = useState('');
  const [refundAmount, setRefundAmount] = useState(10);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) return;

    const u1 = onSnapshot(
      collection(db, 'users'),
      (s) => setAllUsers(s.docs.map((d) => d.data() as UserProfile)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );
    const u2 = onSnapshot(
      collection(db, 'advertisements'),
      (s) => setAllAds(s.docs.map((d) => d.data() as Advertisement)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'advertisements')
    );
    const u3 = onSnapshot(
      query(collection(db, 'transactions'), orderBy('createdAt', 'desc'), limit(100)),
      (s) => setAllTx(s.docs.map((d) => d.data() as Transaction)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );
    const u4 = onSnapshot(
      collection(db, 'reports'),
      (s) => setAllReports(s.docs.map((d) => d.data() as AbuseReport)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'reports')
    );
    const u5 = onSnapshot(
      query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(60)),
      (s) => setAuditLogs(s.docs.map((d) => d.data() as AuditLog)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
    );
    const u6 = onSnapshot(
      collection(db, 'deposit_requests'),
      (s) => {
        const items = s.docs.map((d) => d.data() as DepositRequest);
        items.sort((a, b) => {
          const am = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? a.createdAt.toMillis() : 0;
          const bm = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? b.createdAt.toMillis() : 0;
          return bm - am;
        });
        setAllDepositRequests(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'deposit_requests')
    );

    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
    };
  }, [authReady, firebaseUser, isAdmin]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-5xl mx-auto p-10 text-sm text-slate-500">Loading...</main>
        <Footer />
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <Shield className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-slate-900">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            This area is restricted to verified platform administrators.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            {t.nav.leaderboard}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const pendingAds = allAds.filter((a) => a.status === 'pending_review');
  const pendingDeposits = allDepositRequests.filter((d) => d.status === 'pending');
  const activeAuctions = auctions.filter((a) => a.status === 'active');
  const totalRevenue = allTx
    .filter((tx) => tx.type === 'auction_settlement' && !tx.isDemo)
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const handleInitProduction = async () => {
    setBusy(true);
    setStatusBanner('');
    try {
      await initializeProductionMarketplaceData(firebaseUser.uid, firebaseUser.email || '', {
        trc20WalletAddress: settingsForm.trc20WalletAddress,
        bybitUid: settingsForm.bybitUid,
      });
      setStatusBanner(
        'Production baseline initialized: multilingual categories, missions, USD settings, and active Round #1 (0 demo ads).'
      );
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Initialization error.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartNewAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const nextNum = (auctions[0]?.roundNumber || 0) + 1;
      const id = `round_${nextNum}_${Date.now().toString(36)}`;
      const startsAt = new Date();
      const endsAt = new Date(Date.now() + newRoundHours * 3600 * 1000);
      await setDoc(doc(db, 'auctions', id), {
        id,
        roundNumber: nextNum,
        title: `Global ${newRoundHours}h Auction Round #${nextNum}`,
        status: 'active',
        durationHours: newRoundHours,
        minBidIncrement: newRoundIncrement,
        highestBid: 0,
        highestBidderAdId: '',
        highestBidderId: '',
        bidCount: 0,
        autoRestart: true,
        isDemo: false,
        startsAt,
        endsAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusBanner(`Started Global Auction Round #${nextNum}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'auctions');
    } finally {
      setBusy(false);
    }
  };

  const handleAuctionStatus = async (
    auction: AuctionRound,
    nextStatus: 'active' | 'paused' | 'cancelled'
  ) => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'auctions', auction.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setStatusBanner(`Auction status changed to "${nextStatus}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `auctions/${auction.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!missionTitle.trim() || !missionDesc.trim()) return;
    setBusy(true);
    try {
      const m: Mission = {
        id: `mission_${Date.now().toString(36)}`,
        title: missionTitle.trim(),
        description: missionDesc.trim(),
        type: missionType,
        rewardPoints: missionPoints,
        requirementKey: missionKey,
        dailyLimit: 1,
        active: true,
      };
      await adminSaveMission(firebaseUser.uid, firebaseUser.email || '', m);
      setMissionTitle('');
      setMissionDesc('');
      setStatusBanner('Mission created.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameUz.trim() || !catNameEn.trim()) return;
    setBusy(true);
    try {
      await adminSaveCategory(firebaseUser.uid, firebaseUser.email || '', {
        id: `cat_${Date.now().toString(36)}`,
        nameUz: catNameUz.trim(),
        nameEn: catNameEn.trim(),
        nameRu: catNameRu.trim() || catNameEn.trim(),
        sortOrder: categories.length + 1,
        active: true,
      });
      setCatNameUz('');
      setCatNameEn('');
      setCatNameRu('');
      setStatusBanner('Category saved.');
    } finally {
      setBusy(false);
    }
  };

  const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
    { id: 'ads', label: `Ads (${pendingAds.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'auctions', label: 'Auctions', icon: <Gavel className="w-4 h-4" /> },
    { id: 'missions', label: 'Missions', icon: <Award className="w-4 h-4" /> },
    {
      id: 'finance',
      label: `Finance & TRC20 (${pendingDeposits.length})`,
      icon: <WalletIcon className="w-4 h-4" />,
    },
    { id: 'settings', label: 'Settings & Audit', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.footer.adminPanel}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Ad moderation, Bybit TRON TRC20 deposit approvals, USD auctions, and audit trail
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleInitProduction}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Database className="w-4 h-4 text-blue-600" />
            Initialize Platform Baseline (Round #1)
          </button>
        </div>

        {statusBanner && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-900">
            {statusBanner}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-200/70 rounded-xl overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Users</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900">
                  {allUsers.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Total Ads</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900">
                  {allAds.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Active Auctions</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-blue-700">
                  {activeAuctions.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Pending Ads</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-amber-700">
                  {pendingAds.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Pending TRC20</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-violet-700">
                  {pendingDeposits.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Settled Revenue</div>
                <div className="mt-1 font-mono tabular-nums text-base font-bold text-emerald-700">
                  {formatCurrency(totalRevenue)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-slate-900 mb-3">
                Pending Advertisement Reviews ({pendingAds.length})
              </h2>
              {pendingAds.length === 0 ? (
                <p className="text-xs text-slate-500">No advertisements waiting for review.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingAds.map((ad) => (
                    <div key={ad.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{ad.title}</div>
                        <div className="text-xs text-slate-500">
                          {ad.businessName} · {ad.websiteUrl}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void adminModerateAd({
                              adminUid: firebaseUser.uid,
                              adminEmail: firebaseUser.email || '',
                              ad,
                              decision: 'approved',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void adminModerateAd({
                              adminUid: firebaseUser.uid,
                              adminEmail: firebaseUser.email || '',
                              ad,
                              decision: 'rejected',
                              reason: 'Did not meet moderation guidelines',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-900">
                User Management ({allUsers.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Business</th>
                    <th className="py-3 px-4">Role / 18+</th>
                    <th className="py-3 px-4 text-right">Points</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{u.displayName}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{u.businessName || '—'}</td>
                      <td className="py-3 px-4 text-slate-700">
                        {u.role} · {u.ageConfirmed18Plus ? '18+ Yes' : '18+ No'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {u.totalMissionPoints || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            u.status === 'active'
                              ? 'text-emerald-700 font-semibold'
                              : 'text-red-700 font-semibold'
                          }
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.email !== firebaseUser.email && (
                          <button
                            type="button"
                            onClick={() =>
                              void adminToggleUserStatus({
                                adminUid: firebaseUser.uid,
                                adminEmail: firebaseUser.email || '',
                                targetUser: u,
                                nextStatus: u.status === 'active' ? 'suspended' : 'active',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Restore'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ADS & CATEGORIES & REPORTS */}
        {tab === 'ads' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  All Advertisements ({allAds.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {allAds.map((ad) => (
                  <div
                    key={ad.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900">{ad.title}</div>
                      <div className="text-xs text-slate-500">
                        {ad.businessName} · {t.statuses[ad.status] || ad.status} ·{' '}
                        {formatCurrency(ad.currentBid || 0)} · {ad.websiteUrl}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void adminModerateAd({
                            adminUid: firebaseUser.uid,
                            adminEmail: firebaseUser.email || '',
                            ad,
                            decision: 'approved',
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void adminModerateAd({
                            adminUid: firebaseUser.uid,
                            adminEmail: firebaseUser.email || '',
                            ad,
                            decision: 'rejected',
                            reason: 'Policy check failed',
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void adminModerateAd({
                            adminUid: firebaseUser.uid,
                            adminEmail: firebaseUser.email || '',
                            ad,
                            decision: 'suspended',
                            reason: 'Suspended by administrator',
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        Suspend
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Categories ({categories.length})
                </h3>
                <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    required
                    value={catNameUz}
                    onChange={(e) => setCatNameUz(e.target.value)}
                    placeholder="Name (UZ)"
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder="Name (EN)"
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    value={catNameRu}
                    onChange={(e) => setCatNameRu(e.target.value)}
                    placeholder="Name (RU)"
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    Add
                  </button>
                </form>
                <div className="divide-y divide-slate-100 text-xs">
                  {categories.map((c) => (
                    <div key={c.id} className="py-2 flex justify-between">
                      <span className="font-medium text-slate-800">{c.nameUz}</span>
                      <span className="text-slate-500">{c.nameEn}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Abuse Reports ({allReports.length})
                </h3>
                {allReports.length === 0 ? (
                  <p className="text-xs text-slate-500">No abuse reports.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {allReports.map((r) => (
                      <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900">{r.adTitle}</div>
                          <div className="text-slate-500">
                            {r.reason} · {r.status}
                          </div>
                        </div>
                        {r.status === 'open' && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateDoc(doc(db, 'reports', r.id), {
                                status: 'reviewed',
                                updatedAt: serverTimestamp(),
                              })
                            }
                            className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold"
                          >
                            Mark Reviewed
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* AUCTIONS */}
        {tab === 'auctions' && (
          <div className="space-y-6">
            <form
              onSubmit={handleStartNewAuction}
              className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-end gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration (hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={newRoundHours}
                  onChange={(e) => setNewRoundHours(Number(e.target.value))}
                  className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl w-32"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Min Increment ($ USD)
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={newRoundIncrement}
                  onChange={(e) => setNewRoundIncrement(Number(e.target.value))}
                  className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl w-44"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold"
              >
                Start New Auction Round
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
              {auctions.map((a) => (
                <div key={a.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{a.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Status: {a.status} · Highest: {formatCurrency(a.highestBid || 0)} ·{' '}
                      {a.bidCount || 0} bids
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {a.status === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleAuctionStatus(a, 'paused')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          Pause
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void adminSettleAuctionRound({
                              adminUid: firebaseUser.uid,
                              adminEmail: firebaseUser.email || '',
                              auction: a,
                              competingAds: allAds,
                              activeBids: recentBids as Bid[],
                              startNextRound: true,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                        >
                          Settle & Start Next Round
                        </button>
                      </>
                    )}
                    {a.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => void handleAuctionStatus(a, 'active')}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                      >
                        Resume
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MISSIONS */}
        {tab === 'missions' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateMission}
              className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 h-fit"
            >
              <h2 className="font-display text-base font-bold text-slate-900">Create Mission</h2>
              <input
                type="text"
                required
                value={missionTitle}
                onChange={(e) => setMissionTitle(e.target.value)}
                placeholder="Mission title"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
              <textarea
                rows={3}
                required
                value={missionDesc}
                onChange={(e) => setMissionDesc(e.target.value)}
                placeholder="Mission description"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={missionType}
                  onChange={(e) => setMissionType(e.target.value as MissionType)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="one_time">One-time</option>
                  <option value="special">Special</option>
                </select>
                <input
                  type="number"
                  min={10}
                  max={1000}
                  value={missionPoints}
                  onChange={(e) => setMissionPoints(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                />
              </div>
              <select
                value={missionKey}
                onChange={(e) => setMissionKey(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="complete_profile">complete_profile</option>
                <option value="verify_account">verify_account</option>
                <option value="submit_ad">submit_ad</option>
                <option value="upload_logo">upload_logo</option>
                <option value="detailed_description">detailed_description</option>
                <option value="valid_website">valid_website</option>
                <option value="complete_promo_setup">complete_promo_setup</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Save Mission
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
              {missions.map((m) => (
                <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{m.title}</div>
                    <div className="text-xs text-slate-500">
                      {m.type} · +{m.rewardPoints} pts · {m.requirementKey}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void adminSaveMission(firebaseUser.uid, firebaseUser.email || '', {
                        ...m,
                        active: !m.active,
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      m.active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.active ? 'Active' : 'Inactive'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FINANCE & BYBIT TRON TRC20 VERIFICATION QUEUE */}
        {tab === 'finance' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Bybit TRON TRC20 & UID Deposit Queue ({allDepositRequests.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verify TronGrid on-chain matches or Bybit UID transfers and credit USD wallets atomically.
                  </p>
                </div>
              </div>

              {allDepositRequests.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No deposit requests submitted yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {allDepositRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 text-sm">
                            {formatCurrency(req.amountUsd)}
                          </span>
                          <span className="text-slate-600 font-medium">
                            · {req.method === 'bybit_trc20' ? 'USDT TRC20' : 'Bybit UID'}
                          </span>
                          <span
                            className={`font-semibold ${
                              req.onChainVerified ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            · {req.onChainVerified ? 'TronGrid On-Chain Verified' : 'Manual Check Required'}
                          </span>
                          <span className="text-slate-400">· {formatTimeAgo(req.createdAt, lang)}</span>
                        </div>
                        <div className="text-slate-600">
                          User: {req.userEmail || req.userId} ({req.userId})
                        </div>
                        <div className="text-slate-500">{req.verificationNote}</div>
                        {req.txHash && (
                          <a
                            href={`https://tronscan.org/#/transaction/${req.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 font-mono hover:underline"
                          >
                            TronScan TxID: {req.txHash}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {req.bybitOrderOrUid && (
                          <div className="font-mono text-slate-700">
                            Bybit Ref/UID: {req.bybitOrderOrUid}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {req.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true);
                                try {
                                  await adminProcessDepositRequest({
                                    adminUid: firebaseUser.uid,
                                    adminEmail: firebaseUser.email || '',
                                    request: req,
                                    decision: 'approved',
                                  });
                                  setStatusBanner(`Credited ${formatCurrency(req.amountUsd)} to ${req.userEmail || req.userId}.`);
                                } catch (err) {
                                  setStatusBanner(err instanceof Error ? err.message : 'Error');
                                } finally {
                                  setBusy(false);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve & Credit USD
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true);
                                try {
                                  await adminProcessDepositRequest({
                                    adminUid: firebaseUser.uid,
                                    adminEmail: firebaseUser.email || '',
                                    request: req,
                                    decision: 'rejected',
                                    note: 'Transfer not found on Bybit/TRON ledger.',
                                  });
                                  setStatusBanner('Deposit request rejected.');
                                } catch (err) {
                                  setStatusBanner(err instanceof Error ? err.message : 'Error');
                                } finally {
                                  setBusy(false);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={`font-semibold ${
                              req.status === 'approved' ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {req.status.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!refundUserId.trim() || !refundReason.trim()) return;
                setBusy(true);
                try {
                  await adminIssueRefund({
                    adminUid: firebaseUser.uid,
                    adminEmail: firebaseUser.email || '',
                    userId: refundUserId.trim(),
                    amount: refundAmount,
                    reason: refundReason.trim(),
                  });
                  setRefundReason('');
                  setStatusBanner('USD refund credited successfully.');
                } catch (err) {
                  setStatusBanner(err instanceof Error ? err.message : 'Error');
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-2xl border border-slate-200 bg-white p-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">User UID</label>
                <input
                  type="text"
                  required
                  value={refundUserId}
                  onChange={(e) => setRefundUserId(e.target.value)}
                  placeholder="UID"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount ($ USD)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Refund reason"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Issue USD Refund
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
              {allTx.map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{tx.type}</div>
                    <div className="text-slate-500">
                      UID: {tx.userId} · {tx.description} · {formatTimeAgo(tx.createdAt, lang)}
                    </div>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-slate-900">
                    {formatCurrency(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS & AUDIT */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (settingsForm.bidWeight + settingsForm.taskWeight !== 100) {
                  setStatusBanner('Bid weight and Task weight must sum to 100.');
                  return;
                }
                setBusy(true);
                try {
                  await adminSaveSettings(firebaseUser.uid, firebaseUser.email || '', settingsForm);
                  setStatusBanner('Global USD & Bybit TRC20 settings saved.');
                } finally {
                  setBusy(false);
                }
              }}
              className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="font-display text-base font-bold text-slate-900">
                Algorithm, USD & Bybit TRC20 Settings
              </h2>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bybit / TRON TRC20 Receiving Address (USDT)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.trc20WalletAddress || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, trc20WalletAddress: e.target.value.trim() })
                    }
                    placeholder="T... (34-character TRON TRC20 address)"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bybit Internal UID
                    </label>
                    <input
                      type="text"
                      value={settingsForm.bybitUid || ''}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, bybitUid: e.target.value.trim() })
                      }
                      placeholder="e.g. 12345678"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Min Deposit ($ USD)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={settingsForm.minDepositUsd ?? 10}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, minDepositUsd: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bid Weight (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={settingsForm.bidWeight}
                    onChange={(e) => {
                      const bw = Number(e.target.value);
                      setSettingsForm({ ...settingsForm, bidWeight: bw, taskWeight: 100 - bw });
                    }}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Task Weight (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={settingsForm.taskWeight}
                    onChange={(e) => {
                      const tw = Number(e.target.value);
                      setSettingsForm({ ...settingsForm, taskWeight: tw, bidWeight: 100 - tw });
                    }}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Max Task Points (for 100%)
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={settingsForm.maxTaskPointsForFullScore}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        maxTaskPointsForFullScore: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Daily Points Cap
                  </label>
                  <input
                    type="number"
                    min={50}
                    value={settingsForm.dailyMissionPointsCap}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        dailyMissionPointsCap: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Min Bid Increment ($ USD)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={settingsForm.minBidIncrement}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, minBidIncrement: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Global Currency
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="USD ($)"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-slate-50 text-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Platform Rules Summary
                </label>
                <textarea
                  rows={3}
                  value={settingsForm.platformRulesUz || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, platformRulesUz: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Save Global Settings
              </button>
            </form>

            <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Audit Log ({auditLogs.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-900">{log.action}</span>
                      <span className="text-slate-400">{formatTimeAgo(log.createdAt, lang)}</span>
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {log.actorEmail || log.actorId} · {log.details}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
