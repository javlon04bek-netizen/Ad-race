'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { ensureUserProfileAndWallet } from '@/lib/firestore-actions';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AlertCircle, CheckCircle2, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import type { LanguageCode } from '@/lib/types';

type AuthMode = 'login' | 'register' | 'reset';

const AUTH_MESSAGES: Record<
  LanguageCode,
  {
    waitBtn: string;
    rulesWord: string;
    errEmailRequired: string;
    errResetSent: string;
    err18Plus: string;
    errNameRequired: string;
    errRegisterSuccess: string;
    errOpNotAllowed: string;
    errBadCred: string;
    errUserNotFound: string;
    errInUse: string;
    errWeakPass: string;
    errPopupClosed: string;
    errPopupBlocked: string;
    errUnauthorizedDomain: string;
    errInvalidEmail: string;
    errTooManyRequests: string;
    errGeneric: string;
  }
> = {
  uz: {
    waitBtn: 'Kuting...',
    rulesWord: 'AD RACE platforma qoidalari',
    errEmailRequired: 'Email manzilingizni kiriting.',
    errResetSent: 'Parolni tiklash havolasi emailingizga yuborildi.',
    err18Plus: 'Pullik USD reklama va auksionlarda qatnashish uchun 18 yoshdan katta bo‘lishingiz shart.',
    errNameRequired: 'Ismingizni kiriting.',
    errRegisterSuccess: 'Ro‘yxatdan o‘tdingiz! Email tasdiqlash havolasi yuborildi.',
    errOpNotAllowed: 'Email/parol kirish usuli Firebase Console’da hali yoqilmagan. Firebase Console → Authentication → Sign-in method → Email/Password ni yoqing.',
    errBadCred: 'Email yoki parol noto‘g‘ri kiritildi.',
    errUserNotFound: 'Bunday email bilan foydalanuvchi topilmadi.',
    errInUse: 'Bu email manzili allaqachon ro‘yxatdan o‘tgan.',
    errWeakPass: 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak.',
    errPopupClosed: 'Google oynasi yopildi. Qayta urinib ko‘ring.',
    errPopupBlocked: 'Telegram/brauzer Google oynasini blokladi. Email va parol orqali kiring yoki tashqi brauzerda oching.',
    errUnauthorizedDomain: 'Ushbu sayt domeni Firebase Authorized domains ro‘yxatiga qo‘shilmagan. Firebase Console → Authentication → Settings → Authorized domains ga domeningizni qo‘shing.',
    errInvalidEmail: 'Email manzili noto‘g‘ri formatda kiritilgan.',
    errTooManyRequests: 'Juda ko‘p urinish. Bir necha daqiqadan so‘ng qayta urinib ko‘ring.',
    errGeneric: 'Kirish jarayonida xatolik yuz berdi. Qayta urinib ko‘ring.',
  },
  en: {
    waitBtn: 'Please wait...',
    rulesWord: 'Platform Rules & Privacy Policy',
    errEmailRequired: 'Please enter your email address.',
    errResetSent: 'Password reset link sent to your email.',
    err18Plus: 'You must be at least 18 years old to participate in paid USD auctions.',
    errNameRequired: 'Please enter your full name.',
    errRegisterSuccess: 'Account created! A verification email has been sent.',
    errOpNotAllowed: 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.',
    errBadCred: 'Incorrect email or password.',
    errUserNotFound: 'No user found with this email address.',
    errInUse: 'This email address is already registered.',
    errWeakPass: 'Password must be at least 6 characters.',
    errPopupClosed: 'Google sign-in popup was closed. Please try again.',
    errPopupBlocked: 'Popup blocked inside Telegram/browser WebView. Please use Email & password or open in external browser.',
    errUnauthorizedDomain: 'This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.',
    errInvalidEmail: 'Invalid email address format.',
    errTooManyRequests: 'Too many attempts. Please wait a moment and try again.',
    errGeneric: 'Authentication failed. Please try again.',
  },
  ru: {
    waitBtn: 'Подождите...',
    rulesWord: 'Правилами и политикой AD RACE',
    errEmailRequired: 'Введите адрес электронной почты.',
    errResetSent: 'Ссылка для сброса пароля отправлена на ваш email.',
    err18Plus: 'Для участия в платных USD аукционах вам должно быть не менее 18 лет.',
    errNameRequired: 'Введите ваше имя.',
    errRegisterSuccess: 'Аккаунт создан! Письмо для подтверждения отправлено.',
    errOpNotAllowed: 'Вход по Email/паролю ещё не включён в Firebase Console (Authentication → Sign-in method).',
    errBadCred: 'Неверный email или пароль.',
    errUserNotFound: 'Пользователь с таким email не найден.',
    errInUse: 'Этот email уже зарегистрирован.',
    errWeakPass: 'Пароль должен содержать минимум 6 символов.',
    errPopupClosed: 'Окно Google было закрыто. Попробуйте ещё раз.',
    errPopupBlocked: 'Всплывающее окно заблокировано в WebView. Используйте вход по Email и паролю.',
    errUnauthorizedDomain: 'Этот домен не добавлен в Firebase Console → Authentication → Settings → Authorized domains.',
    errInvalidEmail: 'Некорректный формат email.',
    errTooManyRequests: 'Слишком много попыток. Подождите немного и повторите.',
    errGeneric: 'Ошибка входа. Пожалуйста, попробуйте снова.',
  },
  tr: {
    waitBtn: 'Lütfen bekleyin...',
    rulesWord: 'AD RACE Platform Kuralları',
    errEmailRequired: 'Lütfen e-posta adresinizi girin.',
    errResetSent: 'Şifre sıfırlama bağlantısı e-postanıza gönderildi.',
    err18Plus: 'Ücretli USD açık artırmalara katılmak için en az 18 yaşında olmalısınız.',
    errNameRequired: 'Lütfen adınızı girin.',
    errRegisterSuccess: 'Hesap oluşturuldu! Doğrulama bağlantısı gönderildi.',
    errOpNotAllowed: 'E-posta/şifre girişi Firebase Console üzerinde henüz aktif değil.',
    errBadCred: 'Hatalı e-posta veya şifre.',
    errUserNotFound: 'Bu e-posta adresine sahip kullanıcı bulunamadı.',
    errInUse: 'Bu e-posta adresi zaten kayıtlı.',
    errWeakPass: 'Şifre en az 6 karakter olmalıdır.',
    errPopupClosed: 'Google giriş penceresi kapatıldı. Tekrar deneyin.',
    errPopupBlocked: 'Açılır pencere engellendi. E-posta ve şifre ile giriş yapın.',
    errUnauthorizedDomain: 'Bu alan adı Firebase Console → Authorized domains listesine eklenmemiş.',
    errInvalidEmail: 'Geçersiz e-posta adresi.',
    errTooManyRequests: 'Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.',
    errGeneric: 'Giriş sırasında hata oluştu. Tekrar deneyin.',
  },
  es: {
    waitBtn: 'Espera un momento...',
    rulesWord: 'Reglas y Política de AD RACE',
    errEmailRequired: 'Ingresa tu correo electrónico.',
    errResetSent: 'Enlace de restablecimiento enviado a tu correo.',
    err18Plus: 'Debes tener al menos 18 años para participar en subastas en USD.',
    errNameRequired: 'Ingresa tu nombre completo.',
    errRegisterSuccess: '¡Cuenta creada! Se envió un correo de verificación.',
    errOpNotAllowed: 'El acceso con correo aún no está habilitado en Firebase Console.',
    errBadCred: 'Correo o contraseña incorrectos.',
    errUserNotFound: 'No existe un usuario con este correo.',
    errInUse: 'Este correo ya está registrado.',
    errWeakPass: 'La contraseña debe tener al menos 6 caracteres.',
    errPopupClosed: 'Se cerró la ventana de Google. Inténtalo de nuevo.',
    errPopupBlocked: 'Ventana emergente bloqueada. Usa correo y contraseña o abre en el navegador.',
    errUnauthorizedDomain: 'Este dominio no está autorizado en Firebase Console → Authorized domains.',
    errInvalidEmail: 'Formato de correo inválido.',
    errTooManyRequests: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
    errGeneric: 'Error de autenticación. Inténtalo de nuevo.',
  },
};

export default function AuthPage() {
  const router = useRouter();
  const { firebaseUser, authReady, lang, t, isTelegramMiniApp } = useMarketplace();
  const m = AUTH_MESSAGES[lang];

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [age18Plus, setAge18Plus] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (authReady && firebaseUser) {
      const next =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('next')
          : null;
      router.replace(next || '/dashboard');
    }
  }, [authReady, firebaseUser, router]);

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) return m.errOpNotAllowed;
    if (msg.includes('auth/unauthorized-domain')) return m.errUnauthorizedDomain;
    if (msg.includes('auth/popup-blocked')) return m.errPopupBlocked;
    if (msg.includes('auth/invalid-email')) return m.errInvalidEmail;
    if (msg.includes('auth/too-many-requests')) return m.errTooManyRequests;
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) return m.errBadCred;
    if (msg.includes('auth/user-not-found')) return m.errUserNotFound;
    if (msg.includes('auth/email-already-in-use')) return m.errInUse;
    if (msg.includes('auth/weak-password')) return m.errWeakPass;
    if (msg.includes('auth/popup-closed-by-user')) return m.errPopupClosed;
    return m.errGeneric;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await ensureUserProfileAndWallet(result.user, {
        ageConfirmed18Plus: age18Plus,
        language: lang,
      });
      router.push('/dashboard');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (mode === 'reset') {
      if (!email.trim()) {
        setErrorMsg(m.errEmailRequired);
        return;
      }
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        setSuccessMsg(m.errResetSent);
      } catch (err) {
        setErrorMsg(mapAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register') {
      if (!age18Plus) {
        setErrorMsg(m.err18Plus);
        return;
      }
      if (!displayName.trim()) {
        setErrorMsg(m.errNameRequired);
        return;
      }
      setLoading(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: displayName.trim() });
        await ensureUserProfileAndWallet(cred.user, {
          displayName: displayName.trim(),
          businessName: businessName.trim(),
          ageConfirmed18Plus: age18Plus,
          language: lang,
        });
        await sendEmailVerification(cred.user).catch(() => {});
        setSuccessMsg(m.errRegisterSuccess);
      } catch (err) {
        setErrorMsg(mapAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await ensureUserProfileAndWallet(cred.user, { language: lang });
      router.push('/dashboard');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login'
                ? t.auth.loginTitle
                : mode === 'register'
                  ? t.auth.registerTitle
                  : t.auth.resetTitle}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {mode === 'login'
                ? t.auth.loginSub
                : mode === 'register'
                  ? t.auth.registerSub
                  : t.auth.resetSub}
            </p>
          </div>

          {/* Segmented Mode Selector */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.auth.tabLogin}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.auth.tabRegister}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'reset' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.auth.tabReset}
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            {t.auth.googleBtn}
          </button>

          {isTelegramMiniApp && (
            <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-[11px] text-blue-900 flex items-start gap-2">
              <Smartphone className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600" />
              <span>{t.auth.tgNote}</span>
            </div>
          )}

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">{t.auth.orEmail}</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.auth.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.auth.businessName}
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="NovaPay Digital"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.auth.email}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.auth.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            )}

            {mode === 'register' && (
              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={age18Plus}
                  onChange={(e) => setAge18Plus(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>
                  {t.auth.ageConfirm}{' '}
                  <Link href="/rules" className="text-blue-700 hover:underline font-medium">
                    ({m.rulesWord})
                  </Link>
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-violet-700 transition-all disabled:opacity-50"
            >
              {loading
                ? m.waitBtn
                : mode === 'login'
                  ? t.auth.submitLogin
                  : mode === 'register'
                    ? t.auth.submitRegister
                    : t.auth.submitReset}
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
