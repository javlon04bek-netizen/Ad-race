import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { Category, Mission } from './types';

export const PRODUCTION_CATEGORIES: Category[] = [
  {
    id: 'cat_fintech',
    nameUz: 'Fintex va Kripto',
    nameEn: 'Fintech & Crypto',
    nameRu: 'Финтех и Крипто',
    nameTr: 'Fintek ve Kripto',
    nameEs: 'Fintech y Cripto',
    descriptionUz: "To'lov tizimlari, kripto va moliyaviy xizmatlar",
    sortOrder: 1,
    active: true,
  },
  {
    id: 'cat_ecommerce',
    nameUz: 'Elektron tijorat',
    nameEn: 'E-commerce',
    nameRu: 'Электронная коммерция',
    nameTr: 'E-ticaret',
    nameEs: 'Comercio electrónico',
    descriptionUz: "Onlayn do'konlar va marketplace xizmatlari",
    sortOrder: 2,
    active: true,
  },
  {
    id: 'cat_education',
    nameUz: 'Ta’lim va Kurslar',
    nameEn: 'Education & Courses',
    nameRu: 'Образование и курсы',
    nameTr: 'Eğitim ve Kurslar',
    nameEs: 'Educación y Cursos',
    descriptionUz: 'IT akademiyalar, kurslar va o‘quv platformalari',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'cat_mobile',
    nameUz: 'Mobil va Telegram ilovalar',
    nameEn: 'Mobile & Mini Apps',
    nameRu: 'Мобильные и Mini Apps',
    nameTr: 'Mobil ve Mini Uygulamalar',
    nameEs: 'Apps Móviles y Mini Apps',
    descriptionUz: 'iOS, Android va Telegram Mini App loyihalari',
    sortOrder: 4,
    active: true,
  },
  {
    id: 'cat_services',
    nameUz: 'Biznes xizmatlar',
    nameEn: 'Business Services',
    nameRu: 'Бизнес-услуги',
    nameTr: 'İş Hizmetleri',
    nameEs: 'Servicios Empresariales',
    descriptionUz: 'B2B, marketing, dizayn va konsalting xizmatlari',
    sortOrder: 5,
    active: true,
  },
  {
    id: 'cat_startup',
    nameUz: 'Startaplar va AI',
    nameEn: 'Startups & SaaS',
    nameRu: 'Стартапы и SaaS',
    nameTr: 'Girişimler ve SaaS',
    nameEs: 'Startups y SaaS',
    descriptionUz: 'Global texnologik startaplar va SaaS mahsulotlar',
    sortOrder: 6,
    active: true,
  },
];

export const PRODUCTION_MISSIONS: Mission[] = [
  {
    id: 'mission_complete_profile',
    title: 'Complete your business profile',
    description: 'Add your business name, phone number, and bio in profile settings.',
    type: 'one_time',
    rewardPoints: 150,
    requirementKey: 'complete_profile',
    dailyLimit: 1,
    active: true,
  },
  {
    id: 'mission_verify_account',
    title: 'Verify account (18+ & Email)',
    description: 'Verify your email address and confirm 18+ compliance in your profile.',
    type: 'one_time',
    rewardPoints: 120,
    requirementKey: 'verify_account',
    dailyLimit: 1,
    active: true,
  },
  {
    id: 'mission_submit_ad',
    title: 'Submit your advertisement',
    description: 'Create and submit at least one advertisement campaign for review.',
    type: 'one_time',
    rewardPoints: 180,
    requirementKey: 'submit_ad',
    dailyLimit: 1,
    active: true,
  },
  {
    id: 'mission_upload_logo',
    title: 'Add ad logo & cover image',
    description: 'Attach a brand logo and cover visual to your advertisement.',
    type: 'daily',
    rewardPoints: 90,
    requirementKey: 'upload_logo',
    dailyLimit: 1,
    active: true,
  },
  {
    id: 'mission_detailed_description',
    title: 'Write a detailed description (80+ chars)',
    description: 'Explain your product or service value clearly for global visitors.',
    type: 'daily',
    rewardPoints: 80,
    requirementKey: 'detailed_description',
    dailyLimit: 1,
    active: true,
  },
  {
    id: 'mission_valid_website',
    title: 'Connect a valid HTTPS website',
    description: 'Attach a working HTTPS website or Telegram Mini App link to your listing.',
    type: 'weekly',
    rewardPoints: 110,
    requirementKey: 'valid_website',
    dailyLimit: 1,
    active: true,
  },
  {
    id: 'mission_promo_setup',
    title: 'Add social & direct contact channels',
    description: 'Include a verified Telegram/social link and direct business contact.',
    type: 'special',
    rewardPoints: 140,
    requirementKey: 'complete_promo_setup',
    dailyLimit: 1,
    active: true,
  },
];

export async function initializeProductionMarketplaceData(
  adminUid: string,
  adminEmail: string,
  overrides?: { trc20WalletAddress?: string; bybitUid?: string }
): Promise<void> {
  const batch = writeBatch(db);

  batch.set(
    doc(db, 'admin_settings', 'global'),
    {
      id: 'global',
      bidWeight: 50,
      taskWeight: 50,
      maxTaskPointsForFullScore: 1000,
      dailyMissionPointsCap: 500,
      defaultAuctionDurationHours: 24,
      minBidIncrement: 5,
      defaultCurrency: 'USD',
      trc20WalletAddress: overrides?.trc20WalletAddress || '',
      bybitUid: overrides?.bybitUid || '',
      minDepositUsd: 10,
      supportedCurrencies: ['USD'],
      paymentProviders: ['bybit_trc20', 'bybit_uid'],
      platformRulesUz:
        'AD RACE ranks all approved advertisements transparently using 50% live USD auction bids and 50% verified mission points. 18+ compliance required for paid bidding.',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  for (const cat of PRODUCTION_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const mission of PRODUCTION_MISSIONS) {
    batch.set(doc(db, 'missions', mission.id), {
      ...mission,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const startsAt = new Date();
  const endsAt = new Date(Date.now() + 24 * 3600 * 1000);
  batch.set(doc(db, 'auctions', 'round_1'), {
    id: 'round_1',
    roundNumber: 1,
    title: 'Global 24h Auction Round #1',
    status: 'active',
    durationHours: 24,
    minBidIncrement: 5,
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

  const logId = `init_${Date.now()}`;
  batch.set(doc(db, 'audit_logs', logId), {
    id: logId,
    actorId: adminUid,
    actorEmail: adminEmail,
    action: 'INIT_PRODUCTION_BASELINE',
    targetType: 'system',
    targetId: 'global',
    details: 'Initialized multilingual categories, missions, USD settings, and Round #1 (0 demo ads).',
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}
