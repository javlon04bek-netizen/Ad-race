'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  Component,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, testConnection } from '@/lib/firebase';
import { DEFAULT_RANKING_SETTINGS, rankAdvertisements, type RankedAdvertisement } from '@/lib/ranking';
import { PRODUCTION_CATEGORIES, PRODUCTION_MISSIONS } from '@/lib/seed-data';
import { ensureUserProfileAndWallet } from '@/lib/firestore-actions';
import { getDictionary, type AppDictionary } from '@/lib/i18n';
import type {
  AdminSettings,
  Advertisement,
  AppNotification,
  AuctionRound,
  Bid,
  Category,
  DepositRequest,
  LanguageCode,
  Mission,
  MissionCompletion,
  Transaction,
  UserProfile,
  Wallet,
} from '@/lib/types';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData?: string;
        initDataUnsafe?: {
          user?: {
            id?: number;
            first_name?: string;
            last_name?: string;
            username?: string;
            language_code?: string;
          };
        };
        ready?: () => void;
        expand?: () => void;
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
      };
    };
  }
}

const VALID_LANGS: LanguageCode[] = ['uz', 'en', 'ru', 'tr', 'es'];
const LANG_STORAGE_KEY = 'adrace_lang';
const LANG_EVENT = 'adrace_lang_change';

function normalizeLang(raw?: string | null): LanguageCode | null {
  if (!raw) return null;
  const lower = raw.toLowerCase().slice(0, 2) as LanguageCode;
  return VALID_LANGS.includes(lower) ? lower : null;
}

function subscribeLang(cb: () => void): () => void {
  window.addEventListener('storage', cb);
  window.addEventListener(LANG_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(LANG_EVENT, cb);
  };
}

function getLangSnapshot(): LanguageCode {
  if (typeof window === 'undefined') return 'uz';
  const stored = normalizeLang(window.localStorage.getItem(LANG_STORAGE_KEY));
  if (stored) return stored;
  const tgLang = normalizeLang(window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code);
  if (tgLang) return tgLang;
  const navLang = normalizeLang(window.navigator?.language);
  return navLang || 'uz';
}

function getLangServerSnapshot(): LanguageCode {
  return 'uz';
}

function subscribeTg(cb: () => void): () => void {
  window.addEventListener('load', cb);
  return () => window.removeEventListener('load', cb);
}

function getTgSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.Telegram?.WebApp?.initData || window.Telegram?.WebApp?.initDataUnsafe?.user);
}

// ─── React Error Boundary ───────────────────────────────────────────────────
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected application error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Application Error</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              A network or rendering error occurred. Please reload the page to retry.
            </p>
            <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-600 break-all max-h-36 overflow-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Marketplace & Auth Context ─────────────────────────────────────────────
const BOOTSTRAP_ADMIN_EMAIL = 'jrohmonaliev76@gmail.com';

interface MarketplaceContextValue {
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  wallet: Wallet | null;
  isAdmin: boolean;
  lang: LanguageCode;
  setLang: (next: LanguageCode) => void;
  t: AppDictionary;
  isTelegramMiniApp: boolean;
  settings: AdminSettings;
  categories: Category[];
  missions: Mission[];
  activeAuction: AuctionRound | null;
  auctions: AuctionRound[];
  recentBids: Bid[];
  approvedAds: Advertisement[];
  rankedAds: RankedAdvertisement[];
  myAds: Advertisement[];
  myCompletions: MissionCompletion[];
  myDepositRequests: DepositRequest[];
  myTransactions: Transaction[];
  notifications: AppNotification[];
  unreadCount: number;
  dataLoading: boolean;
  signOutUser: () => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | undefined>(undefined);

export function AppProviders({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);

  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getLangServerSnapshot);
  const isTelegramMiniApp = useSyncExternalStore(subscribeTg, getTgSnapshot, () => false);
  const t = useMemo(() => getDictionary(lang), [lang]);

  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_RANKING_SETTINGS);
  const [rawCategories, setRawCategories] = useState<Category[]>([]);
  const [rawMissions, setRawMissions] = useState<Mission[]>([]);
  const [rawAuctions, setRawAuctions] = useState<AuctionRound[]>([]);
  const [rawBids, setRawBids] = useState<Bid[]>([]);
  const [rawApprovedAds, setRawApprovedAds] = useState<Advertisement[]>([]);
  const [myAds, setMyAds] = useState<Advertisement[]>([]);
  const [myCompletions, setMyCompletions] = useState<MissionCompletion[]>([]);
  const [myDepositRequests, setMyDepositRequests] = useState<DepositRequest[]>([]);
  const [myTransactions, setMyTransactions] = useState<Transaction[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const setLang = useCallback(
    (next: LanguageCode) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
        window.dispatchEvent(new Event(LANG_EVENT));
      }
      if (firebaseUser) {
        updateDoc(doc(db, 'users', firebaseUser.uid), { language: next }).catch(() => {});
      }
    },
    [firebaseUser]
  );

  // Initialize Telegram WebApp bridge & Firestore check
  useEffect(() => {
    void testConnection();
    const tg = window.Telegram?.WebApp;
    if (tg) {
      try {
        tg.ready?.();
        tg.expand?.();
        tg.setHeaderColor?.('#ffffff');
        tg.setBackgroundColor?.('#ffffff');
      } catch {
        // Ignore outside Telegram
      }
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        try {
          await ensureUserProfileAndWallet(user, { language: getLangSnapshot() });
        } catch {
          // Handled safely in listeners
        }
      } else {
        setUserProfile(null);
        setWallet(null);
        setMyAds([]);
        setMyCompletions([]);
        setMyDepositRequests([]);
        setMyTransactions([]);
        setNotifications([]);
      }
    });
    return () => unsub();
  }, []);

  // Public Firestore real-time subscriptions
  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, 'admin_settings', 'global'),
      (snap) => {
        if (snap.exists()) {
          setSettings(snap.data() as AdminSettings);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'admin_settings/global')
    );

    const unsubCats = onSnapshot(
      query(collection(db, 'categories'), orderBy('sortOrder', 'asc')),
      (snap) => {
        setRawCategories(snap.docs.map((d) => d.data() as Category));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
    );

    const unsubMissions = onSnapshot(
      collection(db, 'missions'),
      (snap) => {
        setRawMissions(snap.docs.map((d) => d.data() as Mission));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'missions')
    );

    const unsubAuctions = onSnapshot(
      query(collection(db, 'auctions'), orderBy('roundNumber', 'desc'), limit(10)),
      (snap) => {
        setRawAuctions(snap.docs.map((d) => d.data() as AuctionRound));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'auctions')
    );

    const unsubBids = onSnapshot(
      query(collection(db, 'bids'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        setRawBids(snap.docs.map((d) => d.data() as Bid));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bids')
    );

    const unsubAds = onSnapshot(
      query(collection(db, 'advertisements'), where('status', '==', 'approved')),
      (snap) => {
        setRawApprovedAds(snap.docs.map((d) => d.data() as Advertisement));
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'advertisements');
      }
    );

    return () => {
      unsubSettings();
      unsubCats();
      unsubMissions();
      unsubAuctions();
      unsubBids();
      unsubAds();
    };
  }, []);

  // Private Firestore subscriptions (strictly gated behind authReady && firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const p = snap.data() as UserProfile;
          setUserProfile(p);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubWallet = onSnapshot(
      doc(db, 'wallets', uid),
      (snap) => {
        if (snap.exists()) setWallet(snap.data() as Wallet);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `wallets/${uid}`)
    );

    const unsubMyAds = onSnapshot(
      query(collection(db, 'advertisements'), where('ownerId', '==', uid)),
      (snap) => {
        setMyAds(snap.docs.map((d) => d.data() as Advertisement));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'advertisements')
    );

    const unsubCompletions = onSnapshot(
      query(collection(db, 'mission_completions'), where('userId', '==', uid)),
      (snap) => {
        setMyCompletions(snap.docs.map((d) => d.data() as MissionCompletion));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'mission_completions')
    );

    const unsubDepositReq = onSnapshot(
      query(collection(db, 'deposit_requests'), where('userId', '==', uid)),
      (snap) => {
        const items = snap.docs.map((d) => d.data() as DepositRequest);
        items.sort((a, b) => {
          const am = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? a.createdAt.toMillis() : 0;
          const bm = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? b.createdAt.toMillis() : 0;
          return bm - am;
        });
        setMyDepositRequests(items.slice(0, 30));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'deposit_requests')
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'transactions'), where('userId', '==', uid)),
      (snap) => {
        const items = snap.docs.map((d) => d.data() as Transaction);
        items.sort((a, b) => {
          const am = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? a.createdAt.toMillis() : 0;
          const bm = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? b.createdAt.toMillis() : 0;
          return bm - am;
        });
        setMyTransactions(items.slice(0, 50));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', uid)),
      (snap) => {
        const items = snap.docs.map((d) => d.data() as AppNotification);
        items.sort((a, b) => {
          const am = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? a.createdAt.toMillis() : 0;
          const bm = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? b.createdAt.toMillis() : 0;
          return bm - am;
        });
        setNotifications(items.slice(0, 30));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubUser();
      unsubWallet();
      unsubMyAds();
      unsubCompletions();
      unsubDepositReq();
      unsubTx();
      unsubNotifs();
    };
  }, [authReady, firebaseUser]);

  // 100% real data — no demo ads
  const approvedAds = useMemo(
    () => rawApprovedAds.filter((ad) => !ad.isDemo),
    [rawApprovedAds]
  );
  const categories = rawCategories.length > 0 ? rawCategories : PRODUCTION_CATEGORIES;
  const missions = rawMissions.length > 0 ? rawMissions : PRODUCTION_MISSIONS;

  const activeAuction = useMemo(() => {
    const realAuctions = rawAuctions.filter((a) => !a.isDemo);
    const active = realAuctions.find((a) => a.status === 'active');
    if (active) return active;
    if (realAuctions.length > 0) return realAuctions[0];
    return null;
  }, [rawAuctions]);

  const rankedAds = useMemo(() => {
    return rankAdvertisements(approvedAds, activeAuction?.highestBid || 0, settings);
  }, [approvedAds, activeAuction, settings]);

  const isAdmin = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    return (
      firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL || userProfile?.role === 'admin'
    );
  }, [firebaseUser, userProfile]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <AppErrorBoundary>
      <MarketplaceContext.Provider
        value={{
          firebaseUser,
          authReady,
          userProfile,
          wallet,
          isAdmin,
          lang,
          setLang,
          t,
          isTelegramMiniApp,
          settings,
          categories,
          missions,
          activeAuction,
          auctions: rawAuctions.filter((a) => !a.isDemo),
          recentBids: rawBids,
          approvedAds,
          rankedAds,
          myAds,
          myCompletions,
          myDepositRequests,
          myTransactions,
          notifications,
          unreadCount,
          dataLoading,
          signOutUser,
        }}
      >
        {children}
      </MarketplaceContext.Provider>
    </AppErrorBoundary>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used inside AppProviders.');
  }
  return ctx;
}
