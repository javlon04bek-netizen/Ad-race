'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sendEmailVerification } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { CheckCircle2, LogOut, Mail, Save, ShieldCheck } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { LANGUAGE_OPTIONS } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

const EXTRA: Record<
  LanguageCode,
  {
    loginPrompt: string;
    verifiedHint: string;
    unverifiedHint: string;
    verifySent: string;
    verifyFail: string;
  }
> = {
  uz: {
    loginPrompt: 'Sozlamalarni tahrirlash uchun hisobingizga kiring.',
    verifiedHint: 'Barcha USD auksion va reklama funksiyalari faol.',
    unverifiedHint: 'Reklama joylash va stavka qo‘yish uchun emailni tasdiqlang.',
    verifySent: 'Tasdiqlash havolasi emailingizga yuborildi.',
    verifyFail: 'Xat yuborishda muammo yuz berdi. Birozdan so‘ng urinib ko‘ring.',
  },
  en: {
    loginPrompt: 'Sign in to manage your profile and language preferences.',
    verifiedHint: 'All USD auction and advertising features are active.',
    unverifiedHint: 'Verify your email to submit ads and participate in bidding.',
    verifySent: 'Verification link sent to your email.',
    verifyFail: 'Failed to send verification email. Please try again shortly.',
  },
  ru: {
    loginPrompt: 'Войдите, чтобы изменить настройки профиля и язык.',
    verifiedHint: 'Все функции USD аукциона и рекламы активны.',
    unverifiedHint: 'Подтвердите email для размещения рекламы и участия в аукционе.',
    verifySent: 'Ссылка для подтверждения отправлена на ваш email.',
    verifyFail: 'Не удалось отправить письмо. Попробуйте позже.',
  },
  tr: {
    loginPrompt: 'Profil ve dil tercihlerini yönetmek için giriş yapın.',
    verifiedHint: 'Tüm USD açık artırma ve reklam özellikleri aktif.',
    unverifiedHint: 'Reklam vermek ve teklif sunmak için e-postanızı doğrulayın.',
    verifySent: 'Doğrulama bağlantısı e-posta adresinize gönderildi.',
    verifyFail: 'E-posta gönderilemedi. Lütfen biraz sonra tekrar deneyin.',
  },
  es: {
    loginPrompt: 'Inicia sesión para editar tu perfil e idioma.',
    verifiedHint: 'Todas las funciones de subasta USD y anuncios están activas.',
    unverifiedHint: 'Verifica tu correo para publicar anuncios y hacer pujas.',
    verifySent: 'Enlace de verificación enviado a tu correo.',
    verifyFail: 'Error al enviar el correo. Inténtalo más tarde.',
  },
};

export default function ProfilePage() {
  const { firebaseUser, userProfile, signOutUser, lang, setLang, t } = useMarketplace();
  const extra = EXTRA[lang];

  const [draft, setDraft] = useState<{
    displayName?: string;
    businessName?: string;
    phone?: string;
    bio?: string;
    ageConfirmed18Plus?: boolean;
    language?: LanguageCode;
    emailNotifications?: boolean;
  }>({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');

  const displayName = draft.displayName ?? userProfile?.displayName ?? '';
  const businessName = draft.businessName ?? userProfile?.businessName ?? '';
  const phone = draft.phone ?? userProfile?.phone ?? '';
  const bio = draft.bio ?? userProfile?.bio ?? '';
  const age18Plus = draft.ageConfirmed18Plus ?? Boolean(userProfile?.ageConfirmed18Plus);
  const selectedLang = draft.language ?? lang ?? userProfile?.language ?? 'uz';
  const emailNotifications = draft.emailNotifications ?? userProfile?.emailNotifications ?? true;

  const setDisplayName = (v: string) => setDraft((d) => ({ ...d, displayName: v }));
  const setBusinessName = (v: string) => setDraft((d) => ({ ...d, businessName: v }));
  const setPhone = (v: string) => setDraft((d) => ({ ...d, phone: v }));
  const setBio = (v: string) => setDraft((d) => ({ ...d, bio: v }));
  const setAge18Plus = (v: boolean) => setDraft((d) => ({ ...d, ageConfirmed18Plus: v }));
  const setSelectedLang = (v: LanguageCode) => setDraft((d) => ({ ...d, language: v }));
  const setEmailNotifications = (v: boolean) => setDraft((d) => ({ ...d, emailNotifications: v }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    setStatusMsg('');
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        displayName: displayName.trim(),
        businessName: businessName.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        ageConfirmed18Plus: age18Plus,
        currency: 'USD',
        language: selectedLang,
        emailNotifications,
        emailVerified: firebaseUser.emailVerified,
        updatedAt: serverTimestamp(),
      });
      setLang(selectedLang);
      setStatusMsg(t.profile.savedOk);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      setVerifyMsg(extra.verifySent);
    } catch {
      setVerifyMsg(extra.verifyFail);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.profile.title}</h1>
          <p className="mt-2 text-sm text-slate-600">{extra.loginPrompt}</p>
          <Link
            href="/auth?next=/profile"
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
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.profile.title}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{firebaseUser.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4" />
            {t.profile.signOut}
          </button>
        </div>

        {/* Email Verification Status */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {firebaseUser.emailVerified ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <Mail className="w-5 h-5 text-amber-600" />
            )}
            <div>
              <div className="text-sm font-semibold text-slate-900">
                {firebaseUser.emailVerified ? t.profile.emailVerified : t.profile.emailUnverified}
              </div>
              <div className="text-xs text-slate-500">
                {firebaseUser.emailVerified ? extra.verifiedHint : extra.unverifiedHint}
              </div>
            </div>
          </div>

          {!firebaseUser.emailVerified && (
            <button
              type="button"
              onClick={handleResendVerification}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
            >
              {t.profile.resendEmail}
            </button>
          )}
        </div>
        {verifyMsg && <p className="text-xs text-blue-700 font-medium">{verifyMsg}</p>}

        {/* Main Profile Form */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.fullName}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.businessName}
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="NovaPay Digital"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.phone}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 123 4567 / @username"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.currencyLabel}
              </label>
              <div className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium">
                {t.profile.currencyValue}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.profile.bio}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.languageLabel}
              </label>
              <select
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value as LanguageCode)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.short})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                {t.profile.emailNotif}
              </label>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={age18Plus}
                onChange={(e) => setAge18Plus(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600"
              />
              <span className="inline-flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span>{t.profile.ageText}</span>
              </span>
            </label>
          </div>

          {statusMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-violet-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? t.profile.saving : t.profile.save}
          </button>
        </form>
      </main>

      <Footer />
    </div>
  );
}
