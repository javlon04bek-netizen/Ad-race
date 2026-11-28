'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SafeImage } from '@/components/ui/SafeImage';
import { getCategoryName, isSafeHttpUrl } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

const PRESET_COVERS: { label: Record<LanguageCode, string>; url: string }[] = [
  {
    label: { uz: 'Fintex va Moliya', en: 'Fintech & Finance', ru: 'Финтех и Финансы', tr: 'Fintek ve Finans', es: 'Fintech y Finanzas' },
    url: '/images/ad_fintech_cover.jpg',
  },
  {
    label: { uz: 'Ta’lim va Kurslar', en: 'EdTech & Courses', ru: 'Образование', tr: 'Eğitim ve Kurslar', es: 'Educación' },
    url: '/images/ad_edu_cover.jpg',
  },
  {
    label: { uz: 'Elektron tijorat', en: 'E-Commerce', ru: 'Маркетплейс', tr: 'E-Ticaret', es: 'Comercio' },
    url: '/images/ad_commerce_cover.jpg',
  },
  {
    label: { uz: 'Mobil ilova', en: 'Mobile App', ru: 'Мобильное ПО', tr: 'Mobil Uygulama', es: 'App Móvil' },
    url: '/images/ad_mobile_cover.jpg',
  },
  {
    label: { uz: 'Startap / Studio', en: 'Startup / Studio', ru: 'Стартап / IT', tr: 'Girişim / Stüdyo', es: 'Startup / Studio' },
    url: '/images/hero_arena_abstract.jpg',
  },
];

const COPY: Record<
  LanguageCode,
  {
    loginTitle: string;
    loginSub: string;
    backToMyAds: string;
    pageTitle: string;
    verifyAlertPrefix: string;
    profileLink: string;
    verifyAlertSuffix: string;
    steps: [string, string, string, string, string];
    s1Title: string;
    adTitleLabel: string;
    adTitlePh: string;
    businessLabel: string;
    businessPh: string;
    categoryLabel: string;
    descLabel: string;
    descPh: string;
    s2Title: string;
    presetLabel: string;
    coverLabel: string;
    logoLabel: string;
    s3Title: string;
    websiteLabel: string;
    socialLabel: string;
    contactLabel: string;
    contactPh: string;
    s4Title: string;
    s4Sub: string;
    s5Title: string;
    s5Sub: string;
    submitReviewBtn: string;
    submittingBtn: string;
    saveDraftBtn: string;
    backBtn: string;
    nextBtn: string;
    errTitle: string;
    errBiz: string;
    errDesc: string;
    errWeb: string;
    errWebSafe: string;
    errSocial: string;
    errEmailVerify: string;
    err18Plus: string;
  }
> = {
  uz: {
    loginTitle: 'Reklama joylashtirish',
    loginSub: 'Yangi reklama kampaniyasi yaratish uchun hisobingizga kiring.',
    backToMyAds: 'Reklamalarimga qaytish',
    pageTitle: 'Yangi reklama joylashtirish',
    verifyAlertPrefix: 'Moderatsiyaga yuborishdan oldin',
    profileLink: 'Profil bo‘limida',
    verifyAlertSuffix: 'email tasdig‘i va 18+ yosh roziligi belgilanganligini tekshiring.',
    steps: ['1. Asosiy', '2. Vizual', '3. Havolalar', '4. Ko‘rinish', '5. Yuborish'],
    s1Title: '1-bosqich: Asosiy ma’lumotlar',
    adTitleLabel: 'Reklama sarlavhasi',
    adTitlePh: 'Masalan: NovaPay Global — B2B tezkor to‘lov tizimi',
    businessLabel: 'Biznes yoki loyiha nomi',
    businessPh: 'Masalan: NovaPay Digital',
    categoryLabel: 'Kategoriya',
    descLabel: 'Batafsil tavsif',
    descPh: 'Mahsulotingiz, xizmatingiz yoki startapingizning asosiy afzalliklari...',
    s2Title: '2-bosqich: Vizual materiallar',
    presetLabel: 'Tayyor studiya muqovasini tanlang yoki HTTPS havola kiriting',
    coverLabel: 'Muqova rasmi URL',
    logoLabel: 'Logotip URL',
    s3Title: '3-bosqich: Manzil va aloqa ma’lumotlari',
    websiteLabel: 'Veb-sayt manzili (majburiy)',
    socialLabel: 'Ijtimoiy tarmoq havolasi (ixtiyoriy)',
    contactLabel: 'Aloqa ma’lumoti (telefon yoki Telegram)',
    contactPh: '+1 555 123 4567 / @username',
    s4Title: '4-bosqich: Reyting ko‘rinishini tekshirish',
    s4Sub: 'Reklamangiz reytingda va katalogda quyidagi ko‘rinishda aks etadi:',
    s5Title: '5-bosqich: Moderatsiyaga yuborish',
    s5Sub: 'Reklamangiz tekshiruvga yuborilgandan so‘ng administrator tomonidan tasdiqlanadi va jonli USD auksionda ishtirok etish huquqini oladi. Qoralama sifatida saqlashingiz ham mumkin.',
    submitReviewBtn: 'Moderatsiyaga yuborish',
    submittingBtn: 'Yuborilmoqda...',
    saveDraftBtn: 'Qoralama sifatida saqlash',
    backBtn: 'Orqaga',
    nextBtn: 'Keyingi bosqich',
    errTitle: 'Reklama sarlavhasi kamida 3 ta belgidan iborat bo‘lishi kerak.',
    errBiz: 'Biznes yoki loyiha nomini kiriting.',
    errDesc: 'Tavsif kamida 10 ta belgidan iborat bo‘lishi kerak.',
    errWeb: 'Haqiqiy veb-sayt manzilini kiriting (https://... bilan).',
    errWebSafe: 'Veb-sayt manzili xavfsizlik tekshiruvidan o‘tmadi.',
    errSocial: 'Ijtimoiy tarmoq havolasi https:// bilan boshlanishi kerak.',
    errEmailVerify: 'Reklama yuborish uchun avval email manzilingizni tasdiqlang.',
    err18Plus: 'Reklama joylash uchun Profil bo‘limida 18+ yosh roziligini tasdiqlang.',
  },
  en: {
    loginTitle: 'Place Advertisement',
    loginSub: 'Sign in to create and submit a new global advertisement.',
    backToMyAds: 'Back to My Ads',
    pageTitle: 'Submit New Advertisement',
    verifyAlertPrefix: 'Before submitting for moderation, ensure email verification and 18+ consent are confirmed in',
    profileLink: 'Profile Settings',
    verifyAlertSuffix: '.',
    steps: ['1. Basics', '2. Visuals', '3. Links', '4. Preview', '5. Submit'],
    s1Title: 'Step 1: Basic Information',
    adTitleLabel: 'Advertisement Headline',
    adTitlePh: 'e.g. NovaPay Global — Instant B2B Settlement',
    businessLabel: 'Business or Project Name',
    businessPh: 'e.g. NovaPay Digital',
    categoryLabel: 'Category',
    descLabel: 'Detailed Description',
    descPh: 'Describe your product, service, or startup value proposition...',
    s2Title: 'Step 2: Visual Assets',
    presetLabel: 'Choose a studio cover preset or paste any HTTPS image URL',
    coverLabel: 'Cover Image URL',
    logoLabel: 'Logo URL',
    s3Title: 'Step 3: Destination & Contact',
    websiteLabel: 'Website URL (required)',
    socialLabel: 'Social / Telegram Link (optional)',
    contactLabel: 'Contact Info (Phone or @Telegram)',
    contactPh: '+1 555 123 4567 / @username',
    s4Title: 'Step 4: Card Preview',
    s4Sub: 'Your advertisement will appear on the global leaderboard as shown below:',
    s5Title: 'Step 5: Submit for Review',
    s5Sub: 'Once submitted, an administrator reviews your listing. After approval, you can place USD bids and claim mission points immediately.',
    submitReviewBtn: 'Submit for Review',
    submittingBtn: 'Submitting...',
    saveDraftBtn: 'Save as Draft',
    backBtn: 'Back',
    nextBtn: 'Next Step',
    errTitle: 'Headline must be at least 3 characters.',
    errBiz: 'Please enter a business or project name.',
    errDesc: 'Description must be at least 10 characters.',
    errWeb: 'Please enter a valid website URL starting with https://.',
    errWebSafe: 'Website URL failed safety verification.',
    errSocial: 'Social link must start with https://.',
    errEmailVerify: 'Please verify your email address before submitting an ad.',
    err18Plus: 'Please confirm 18+ eligibility in Profile Settings first.',
  },
  ru: {
    loginTitle: 'Разместить рекламу',
    loginSub: 'Войдите, чтобы создать и отправить рекламную кампанию.',
    backToMyAds: 'Назад к объявлениям',
    pageTitle: 'Новое объявление',
    verifyAlertPrefix: 'Перед отправкой на модерацию убедитесь, что подтверждены email и 18+ в разделе',
    profileLink: 'Профиль',
    verifyAlertSuffix: '.',
    steps: ['1. Основное', '2. Визуал', '3. Ссылки', '4. Превью', '5. Отправка'],
    s1Title: 'Шаг 1: Основная информация',
    adTitleLabel: 'Заголовок рекламы',
    adTitlePh: 'Например: NovaPay Global — платежи для бизнеса',
    businessLabel: 'Название бизнеса или проекта',
    businessPh: 'Например: NovaPay Digital',
    categoryLabel: 'Категория',
    descLabel: 'Подробное описание',
    descPh: 'Опишите преимущества вашего продукта, сервиса или стартапа...',
    s2Title: 'Шаг 2: Визуальные материалы',
    presetLabel: 'Выберите готовую обложку или вставьте HTTPS-ссылку',
    coverLabel: 'URL обложки',
    logoLabel: 'URL логотипа',
    s3Title: 'Шаг 3: Ссылки и контакты',
    websiteLabel: 'Веб-сайт (обязательно)',
    socialLabel: 'Telegram / соцсети (необязательно)',
    contactLabel: 'Контакт для связи (телефон или @Telegram)',
    contactPh: '+1 555 123 4567 / @username',
    s4Title: 'Шаг 4: Предпросмотр карточки',
    s4Sub: 'Так ваша реклама будет выглядеть в рейтинге и каталоге:',
    s5Title: 'Шаг 5: Отправка на модерацию',
    s5Sub: 'После проверки администратором объявление получит доступ к живому USD аукциону и заданиям.',
    submitReviewBtn: 'Отправить на модерацию',
    submittingBtn: 'Отправка...',
    saveDraftBtn: 'Сохранить черновик',
    backBtn: 'Назад',
    nextBtn: 'Далее',
    errTitle: 'Заголовок должен содержать минимум 3 символа.',
    errBiz: 'Укажите название бизнеса или проекта.',
    errDesc: 'Описание должно содержать минимум 10 символов.',
    errWeb: 'Введите корректный URL сайта (начинающийся с https://).',
    errWebSafe: 'URL сайта не прошёл проверку безопасности.',
    errSocial: 'Ссылка на соцсети должна начинаться с https://.',
    errEmailVerify: 'Подтвердите email перед отправкой рекламы.',
    err18Plus: 'Подтвердите возраст 18+ в настройках профиля.',
  },
  tr: {
    loginTitle: 'Reklam Yayınla',
    loginSub: 'Yeni bir reklam kampanyası oluşturmak için giriş yapın.',
    backToMyAds: 'Reklamlarıma Dön',
    pageTitle: 'Yeni Reklam Oluştur',
    verifyAlertPrefix: 'İncelemeye göndermeden önce e-posta doğrulamasını ve 18+ onayını kontrol edin:',
    profileLink: 'Profil Ayarları',
    verifyAlertSuffix: '.',
    steps: ['1. Temel', '2. Görsel', '3. Bağlantı', '4. Önizleme', '5. Gönder'],
    s1Title: '1. Adım: Temel Bilgiler',
    adTitleLabel: 'Reklam Başlığı',
    adTitlePh: 'Örn: NovaPay Global — Anında B2B Ödeme',
    businessLabel: 'İşletme veya Proje Adı',
    businessPh: 'Örn: NovaPay Digital',
    categoryLabel: 'Kategori',
    descLabel: 'Detaylı Açıklama',
    descPh: 'Ürününüzün, hizmetinizin veya girişiminizin temel avantajları...',
    s2Title: '2. Adım: Görsel Materyaller',
    presetLabel: 'Hazır kapak seçin veya HTTPS görsel bağlantısı girin',
    coverLabel: 'Kapak Görseli URL',
    logoLabel: 'Logo URL',
    s3Title: '3. Adım: Bağlantılar ve İletişim',
    websiteLabel: 'Web Sitesi URL (zorunlu)',
    socialLabel: 'Sosyal Medya / Telegram (isteğe bağlı)',
    contactLabel: 'İletişim Bilgisi (Telefon veya @Telegram)',
    contactPh: '+1 555 123 4567 / @username',
    s4Title: '4. Adım: Kart Önizlemesi',
    s4Sub: 'Reklamınız sıralama tablosunda aşağıdaki gibi görünecektir:',
    s5Title: '5. Adım: Onaya Gönder',
    s5Sub: 'Yönetici onayının ardından reklamınız canlı USD açık artırmasına katılabilir. İsterseniz taslak olarak kaydedin.',
    submitReviewBtn: 'İncelemeye Gönder',
    submittingBtn: 'Gönderiliyor...',
    saveDraftBtn: 'Taslak Olarak Kaydet',
    backBtn: 'Geri',
    nextBtn: 'Sonraki Adım',
    errTitle: 'Başlık en az 3 karakter olmalıdır.',
    errBiz: 'Lütfen işletme veya proje adını girin.',
    errDesc: 'Açıklama en az 10 karakter olmalıdır.',
    errWeb: 'Geçerli bir https:// web sitesi adresi girin.',
    errWebSafe: 'Web sitesi URL güvenlik kontrolünden geçemedi.',
    errSocial: 'Sosyal medya bağlantısı https:// ile başlamalıdır.',
    errEmailVerify: 'Reklam göndermeden önce e-postanızı doğrulayın.',
    err18Plus: 'Profil Ayarlarından 18+ yaş onayını tamamlayın.',
  },
  es: {
    loginTitle: 'Publicar Anuncio',
    loginSub: 'Inicia sesión para crear y enviar una nueva campaña.',
    backToMyAds: 'Volver a Mis Anuncios',
    pageTitle: 'Crear Nuevo Anuncio',
    verifyAlertPrefix: 'Antes de enviar a revisión, verifica tu correo y confirma ser mayor de 18 años en',
    profileLink: 'Perfil',
    verifyAlertSuffix: '.',
    steps: ['1. Básico', '2. Visual', '3. Enlaces', '4. Vista', '5. Enviar'],
    s1Title: 'Paso 1: Información Básica',
    adTitleLabel: 'Título del Anuncio',
    adTitlePh: 'Ej: NovaPay Global — Pagos B2B al Instante',
    businessLabel: 'Nombre del Negocio o Proyecto',
    businessPh: 'Ej: NovaPay Digital',
    categoryLabel: 'Categoría',
    descLabel: 'Descripción Detallada',
    descPh: 'Describe la propuesta de valor de tu producto o startup...',
    s2Title: 'Paso 2: Recursos Visuales',
    presetLabel: 'Elige una portada de estudio o pega una URL HTTPS',
    coverLabel: 'URL de Portada',
    logoLabel: 'URL de Logotipo',
    s3Title: 'Paso 3: Enlaces y Contacto',
    websiteLabel: 'Sitio Web (obligatorio)',
    socialLabel: 'Red Social / Telegram (opcional)',
    contactLabel: 'Contacto (Teléfono o @Telegram)',
    contactPh: '+1 555 123 4567 / @username',
    s4Title: 'Paso 4: Vista Previa',
    s4Sub: 'Tu anuncio aparecerá en el ranking global de esta forma:',
    s5Title: 'Paso 5: Enviar a Revisión',
    s5Sub: 'Tras la aprobación del administrador, podrás hacer pujas en USD y ganar puntos de misión.',
    submitReviewBtn: 'Enviar a Revisión',
    submittingBtn: 'Enviando...',
    saveDraftBtn: 'Guardar Borrador',
    backBtn: 'Atrás',
    nextBtn: 'Siguiente',
    errTitle: 'El título debe tener al menos 3 caracteres.',
    errBiz: 'Ingresa el nombre del negocio o proyecto.',
    errDesc: 'La descripción debe tener al menos 10 caracteres.',
    errWeb: 'Ingresa un sitio web válido que comience con https://.',
    errWebSafe: 'La URL del sitio web no pasó la verificación de seguridad.',
    errSocial: 'El enlace social debe comenzar con https://.',
    errEmailVerify: 'Verifica tu correo electrónico antes de publicar.',
    err18Plus: 'Confirma ser mayor de 18 años en tu Perfil.',
  },
};

export default function NewAdvertisementWizardPage() {
  const router = useRouter();
  const { firebaseUser, userProfile, categories, lang, t } = useMarketplace();
  const c = COPY[lang];

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [businessName, setBusinessName] = useState(userProfile?.businessName || '');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat_startup');

  const [coverUrl, setCoverUrl] = useState(PRESET_COVERS[0].url);
  const [logoUrl, setLogoUrl] = useState(PRESET_COVERS[0].url);

  const [websiteUrl, setWebsiteUrl] = useState('');
  const [socialUrl, setSocialUrl] = useState('');
  const [contactInfo, setContactInfo] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedCategory = categories.find((cat) => cat.id === categoryId);

  const validateStep = async (): Promise<boolean> => {
    setErrorMsg('');
    if (step === 1) {
      if (title.trim().length < 3) {
        setErrorMsg(c.errTitle);
        return false;
      }
      if (businessName.trim().length < 2) {
        setErrorMsg(c.errBiz);
        return false;
      }
      if (description.trim().length < 10) {
        setErrorMsg(c.errDesc);
        return false;
      }
    }
    if (step === 3) {
      if (!isSafeHttpUrl(websiteUrl.trim())) {
        setErrorMsg(c.errWeb);
        return false;
      }
      const res = await fetch('/api/validate-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: websiteUrl.trim() }),
      });
      const data = (await res.json()) as { valid?: boolean; error?: string };
      if (!res.ok || !data.valid) {
        setErrorMsg(data.error || c.errWebSafe);
        return false;
      }
      if (socialUrl.trim() && !isSafeHttpUrl(socialUrl.trim())) {
        setErrorMsg(c.errSocial);
        return false;
      }
    }
    return true;
  };

  const handleNext = async () => {
    const ok = await validateStep();
    if (ok) setStep((s) => Math.min(5, s + 1));
  };

  const handlePublish = async (targetStatus: 'pending_review' | 'draft') => {
    if (!firebaseUser) return;
    setErrorMsg('');
    if (!firebaseUser.emailVerified) {
      setErrorMsg(c.errEmailVerify);
      return;
    }
    if (!userProfile?.ageConfirmed18Plus) {
      setErrorMsg(c.err18Plus);
      return;
    }

    setSubmitting(true);
    const adRef = doc(collection(db, 'advertisements'));
    const adId = adRef.id;
    try {
      await setDoc(adRef, {
        id: adId,
        ownerId: firebaseUser.uid,
        ownerName: userProfile.displayName || firebaseUser.displayName || 'Advertiser',
        title: title.trim(),
        businessName: businessName.trim(),
        description: description.trim(),
        categoryId,
        categoryName: selectedCategory ? getCategoryName(selectedCategory, lang) : t.podium.project,
        logoUrl: logoUrl.trim() || coverUrl.trim(),
        coverUrl: coverUrl.trim(),
        websiteUrl: websiteUrl.trim(),
        socialUrl: socialUrl.trim(),
        contactInfo: contactInfo.trim(),
        status: targetStatus,
        rejectionReason: '',
        verified: false,
        currentBid: 0,
        verifiedMissionPoints: 0,
        bidScore: 0,
        taskScore: 0,
        totalScore: 0,
        viewsCount: 0,
        clicksCount: 0,
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      router.push('/my-ads');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `advertisements/${adId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">{c.loginTitle}</h1>
          <p className="mt-2 text-sm text-slate-600">{c.loginSub}</p>
          <Link
            href="/auth?next=/my-ads/new"
            className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            {t.nav.login}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href="/my-ads"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {c.backToMyAds}
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {c.pageTitle}
            </h1>
          </div>
        </div>

        {(!firebaseUser.emailVerified || !userProfile?.ageConfirmed18Plus) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              {c.verifyAlertPrefix}{' '}
              <Link href="/profile" className="font-semibold underline">
                {c.profileLink}
              </Link>
              {c.verifyAlertSuffix}
            </span>
          </div>
        )}

        {/* Step Progress Indicator */}
        <div className="grid grid-cols-5 gap-2">
          {c.steps.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <div
                key={label}
                className={`rounded-xl px-2.5 py-2 text-center text-[11px] font-semibold border ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                {label}
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">{c.s1Title}</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {c.adTitleLabel}
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={c.adTitlePh}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.businessLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder={c.businessPh}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.categoryLabel}
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {getCategoryName(cat, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {c.descLabel}
                </label>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={c.descPh}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">{c.s2Title}</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  {c.presetLabel}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                  {PRESET_COVERS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setCoverUrl(preset.url);
                        setLogoUrl(preset.url);
                      }}
                      className={`rounded-xl overflow-hidden border p-1 text-left transition-all ${
                        coverUrl === preset.url
                          ? 'border-blue-600 ring-2 ring-blue-600/20'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100">
                        <SafeImage
                          src={preset.url}
                          alt={preset.label[lang]}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="mt-1 text-[10px] font-medium text-slate-700 truncate px-1">
                        {preset.label[lang]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.coverLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={512}
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.logoLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={512}
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">{c.s3Title}</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {c.websiteLabel}
                </label>
                <input
                  type="url"
                  maxLength={512}
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://company.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {c.socialLabel}
                </label>
                <input
                  type="url"
                  maxLength={512}
                  value={socialUrl}
                  onChange={(e) => setSocialUrl(e.target.value)}
                  placeholder="https://t.me/company"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {c.contactLabel}
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder={c.contactPh}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">{c.s4Title}</h2>
              <p className="text-xs text-slate-500">{c.s4Sub}</p>
              <div className="rounded-2xl border border-slate-200 overflow-hidden max-w-md">
                <div className="aspect-[4/3] bg-slate-100">
                  <SafeImage
                    src={coverUrl || logoUrl}
                    alt={title}
                    fallbackText={businessName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="text-xs text-slate-500 mb-1">
                    {businessName} · {selectedCategory ? getCategoryName(selectedCategory, lang) : ''}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-3">{description}</p>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">{c.s5Title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{c.s5Sub}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePublish('pending_review')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-violet-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? c.submittingBtn : c.submitReviewBtn}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePublish('draft')}
                  className="px-5 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {c.saveDraftBtn}
                </button>
              </div>
            </div>
          )}

          {/* Wizard Navigation Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {c.backBtn}
            </button>

            {step < 5 && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                {c.nextBtn}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
