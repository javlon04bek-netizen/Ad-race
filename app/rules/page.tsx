'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useMarketplace } from '@/components/providers/AppProviders';
import { formatCurrency } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

const RULES_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    s1Title: string;
    s1Desc: string;
    s1Tie: string;
    s2Title: string;
    s2Bullets: (hours: number, minInc: string, minDep: string) => string[];
    s3Title: string;
    s3Bullets: (cap: number) => string[];
    s4Title: string;
    s4Desc: string;
    backCta: string;
  }
> = {
  uz: {
    title: 'Platforma qoidalari, shartlar va maxfiylik siyosati',
    subtitle: 'AD RACE global ekotizimida shaffof USD raqobat, Bybit TRC20 to‘lov xavfsizligi va anti-frod qoidalari.',
    s1Title: '1. Gibrid reyting algoritmi',
    s1Desc: 'Har bir tasdiqlangan reklama maksimal 100 ballik tizimda baholanadi:',
    s1Tie: 'Agar ikki reklamaning umumiy balli teng bo‘lib qolsa, avval yuqoriroq USD stavka qo‘ygan reklama, so‘ng ushbu ballga ertaroq erishgan reklama yuqori o‘ringa chiqadi.',
    s2Title: '2. USD Auksion va Bybit TRON (TRC20) hamyon qoidalari',
    s2Bullets: (hours, minInc, minDep) => [
      `Auksion raundi standart holatda ${hours} soat davom etadi. Minimal stavka oshirish qadami: ${minInc}.`,
      `Hamyonni to‘ldirish Bybit TRON (TRC20) USDT tarmog‘i yoki Bybit Internal UID orqali amalga oshiriladi (minimal to‘ldirish: ${minDep}).`,
      'Barcha TRON (TRC20) tranzaksiya xeshlari (TxID) serverda TronGrid orqali tekshiriladi va bir martalik unikal kalit bilan takroriy foydalanishdan himoyalanadi.',
      'Stavka qo‘yilganda USD mablag‘ “Band qilingan mablag‘” qismiga o‘tadi. Raund yakunida g‘olib bo‘lmagan ishtirokchilarning mablag‘i avtomatik qaytariladi. Pullik auksion faqat 18+ foydalanuvchilar uchun.',
    ],
    s3Title: '3. Kunlik vazifalar va anti-frod siyosati',
    s3Bullets: (cap) => [
      `Har bir vazifa belgilangan davr (kunlik, haftalik, bir martalik) ichida faqat bir marta mukofotlanadi. Kunlik maksimal vazifa balli limiti: ${cap} ball.`,
      'Soxta kliklar, bot faolligi, takroriy TxID yuborish yoki avtomatlashtirilgan trafik qat’iyan taqiqlanadi va akkaunt bloklanishiga olib keladi.',
    ],
    s4Title: '4. Maxfiylik va ma’lumotlar xavfsizligi',
    s4Desc: 'Shaxsiy aloqa ma’lumotlari, USD hamyon balansi va to‘lov yozuvlari faqat hisob egasi hamda vakolatli administratorlar uchun ko‘rinadi.',
    backCta: 'Jonli reytingga qaytish',
  },
  en: {
    title: 'Platform Rules, Terms & Privacy Policy',
    subtitle: 'Transparent USD competition rules, Bybit TRON (TRC20) settlement standards, and user data protection on AD RACE.',
    s1Title: '1. Hybrid Ranking Algorithm',
    s1Desc: 'Every approved advertisement is scored out of 100 points:',
    s1Tie: 'When two advertisements tie on total score, the one with the higher valid USD bid ranks above; if still tied, the earlier achievement takes precedence.',
    s2Title: '2. USD Auction & Bybit TRON (TRC20) Wallet Rules',
    s2Bullets: (hours, minInc, minDep) => [
      `Default auction rounds run for ${hours} hours. Minimum bid increment: ${minInc}.`,
      `Deposits are processed in USD via USDT on the TRON (TRC20) network or Bybit Internal UID transfer (minimum deposit: ${minDep}).`,
      'Every TRON (TRC20) TxID is verified server-side against TronGrid and permanently locked against duplicate replay attempts.',
      'Placing a bid moves USD into your Reserved Balance atomically. Non-winning participants receive automatic releases upon round settlement. Must be 18+ to bid.',
    ],
    s3Title: '3. Daily Missions & Anti-Fraud Policy',
    s3Bullets: (cap) => [
      `Each mission awards points once per period (daily, weekly, or one-time). Daily points cap: ${cap} points.`,
      'Fake clicks, automated bot traffic, duplicate transaction hashes, or score manipulation result in immediate account suspension.',
    ],
    s4Title: '4. Privacy & Data Security',
    s4Desc: 'Private contact info, USD balances, and deposit logs are visible only to the account owner and verified administrators.',
    backCta: 'Back to Live Leaderboard',
  },
  ru: {
    title: 'Правила платформы, условия и политика конфиденциальности',
    subtitle: 'Прозрачные правила USD-конкуренции, пополнений через Bybit TRON (TRC20) и защиты данных в экосистеме AD RACE.',
    s1Title: '1. Гибридный алгоритм рейтинга',
    s1Desc: 'Каждое одобренное объявление оценивается по 100-балльной шкале:',
    s1Tie: 'При равенстве итоговых баллов преимущество получает кампания с более высокой ставкой в USD, затем — достигшая результата раньше.',
    s2Title: '2. Правила USD аукциона и кошелька Bybit TRON (TRC20)',
    s2Bullets: (hours, minInc, minDep) => [
      `Стандартная длительность раунда: ${hours} ч. Минимальный шаг ставки: ${minInc}.`,
      `Пополнение баланса в USD принимается в USDT через сеть TRON (TRC20) или внутренний перевод Bybit UID (мин. депозит: ${minDep}).`,
      'Каждый TxID в сети TRON (TRC20) проверяется сервером через TronGrid и блокируется от повторного использования.',
      'При ставке средства резервируются атомарно. По итогам раунда резерв невыигравших участников возвращается. Участие разрешено с 18 лет.',
    ],
    s3Title: '3. Задания и политика антифрода',
    s3Bullets: (cap) => [
      `Каждое задание засчитывается один раз за период (день, неделя или разово). Дневной лимит: ${cap} баллов.`,
      'Накрутка кликов, боты и отправка чужих или повторных TxID приводят к блокировке аккаунта.',
    ],
    s4Title: '4. Конфиденциальность и безопасность',
    s4Desc: 'Контактные данные, баланс кошелька и история заявок видны только владельцу аккаунта и администраторам.',
    backCta: 'Вернуться к рейтингу',
  },
  tr: {
    title: 'Platform Kuralları, Koşullar ve Gizlilik Politikası',
    subtitle: 'AD RACE küresel ekosisteminde şeffaf USD rekabet kuralları, Bybit TRON (TRC20) ödeme güvenliği ve veri koruma ilkeleri.',
    s1Title: '1. Hibrit Sıralama Algoritması',
    s1Desc: 'Onaylanan her reklam 100 puan üzerinden değerlendirilir:',
    s1Tie: 'Toplam puanların eşit olması durumunda daha yüksek USD teklifine sahip reklam, ardından puana daha erken ulaşan reklam öne geçer.',
    s2Title: '2. USD Açık Artırma ve Bybit TRON (TRC20) Cüzdan Kuralları',
    s2Bullets: (hours, minInc, minDep) => [
      `Varsayılan açık artırma turu ${hours} saat sürer. Minimum teklif artışı: ${minInc}.`,
      `USD bakiye yüklemeleri TRON (TRC20) USDT ağı veya Bybit Dahili UID ile yapılır (minimum yatırım: ${minDep}).`,
      'Her TRON (TRC20) TxID karması sunucuda TronGrid üzerinden doğrulanır ve tekrar kullanımına karşı kilitlenir.',
      'Teklif verildiğinde tutar rezerve bakiyeye aktarılır. Tur sonunda kazanmayan tutarlar otomatik serbest bırakılır. Katılım için 18+ yaş şarttır.',
    ],
    s3Title: '3. Günlük Görevler ve Sahtecilik Önleme',
    s3Bullets: (cap) => [
      `Her görev dönem başına yalnızca bir kez ödüllendirilir. Günlük görev puanı limiti: ${cap} puan.`,
      'Sahte tıklamalar, bot trafiği veya sahte/tekrarlı TxID bildirimi hesap askıya alınmasına yol açar.',
    ],
    s4Title: '4. Gizlilik ve Veri Güvenliği',
    s4Desc: 'Kişisel iletişim bilgileri, USD cüzdan bakiyesi ve yatırım kayıtları yalnızca hesap sahibi ve yetkili yöneticiler tarafından görülür.',
    backCta: 'Canlı Sıralamaya Dön',
  },
  es: {
    title: 'Reglas de la Plataforma, Términos y Privacidad',
    subtitle: 'Normas transparentes de competencia en USD, depósitos Bybit TRON (TRC20) y protección de datos en AD RACE.',
    s1Title: '1. Algoritmo de Ranking Híbrido',
    s1Desc: 'Cada anuncio aprobado se evalúa sobre un máximo de 100 puntos:',
    s1Tie: 'En caso de empate en puntuación total, se posiciona primero la puja en USD más alta y luego quien haya alcanzado el puntaje antes.',
    s2Title: '2. Reglas de Subasta USD y Billetera Bybit TRON (TRC20)',
    s2Bullets: (hours, minInc, minDep) => [
      `Las rondas duran ${hours} horas por defecto. Incremento mínimo de puja: ${minInc}.`,
      `Los depósitos en USD se realizan mediante USDT en la red TRON (TRC20) o transferencia interna Bybit UID (mínimo: ${minDep}).`,
      'Cada TxID de TRON (TRC20) se verifica en el servidor vía TronGrid y queda bloqueado contra reutilización.',
      'Al pujar, los fondos pasan atómicamente a Saldo Reservado. Al cerrar la ronda, los fondos no ganadores se liberan automáticamente. Solo mayores de 18 años.',
    ],
    s3Title: '3. Misiones Diarias y Política Antifraude',
    s3Bullets: (cap) => [
      `Cada misión otorga puntos una sola vez por periodo. Límite diario: ${cap} puntos.`,
      'Los clics falsos, bots o envío duplicado de TxID conllevan la suspensión de la cuenta.',
    ],
    s4Title: '4. Privacidad y Seguridad',
    s4Desc: 'Los datos privados de contacto, saldo en USD y solicitudes solo son visibles para el titular y los administradores.',
    backCta: 'Volver al Ranking en Vivo',
  },
};

export default function RulesPage() {
  const { settings, lang } = useMarketplace();
  const r = RULES_COPY[lang];
  const minInc = formatCurrency(settings.minBidIncrement);
  const minDep = formatCurrency(settings.minDepositUsd || 10);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            {r.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{r.subtitle}</p>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {r.s1Title} ({settings.bidWeight}% / {settings.taskWeight}%)
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">{r.s1Desc}</p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 space-y-1.5">
            <div>bidScore = {settings.bidWeight} × (adBidUSD / highestValidBidInRound)</div>
            <div>
              taskScore = {settings.taskWeight} × min(verifiedMissionPoints /{' '}
              {settings.maxTaskPointsForFullScore}, 1)
            </div>
            <div>totalScore = bidScore + taskScore</div>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{r.s1Tie}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">{r.s2Title}</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-2 leading-relaxed">
            {r.s2Bullets(settings.defaultAuctionDurationHours, minInc, minDep).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">{r.s3Title}</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-2 leading-relaxed">
            {r.s3Bullets(settings.dailyMissionPointsCap).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">{r.s4Title}</h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {r.s4Desc}
            {settings.platformRulesUz ? ` ${settings.platformRulesUz}` : ''}
          </p>
        </section>

        <div className="pt-4">
          <Link
            href="/"
            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
          >
            {r.backCta}
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
