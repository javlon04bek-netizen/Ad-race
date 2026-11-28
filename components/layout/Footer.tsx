'use client';

import React from 'react';
import Link from 'next/link';
import { useMarketplace } from '@/components/providers/AppProviders';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export function Footer() {
  const { isAdmin, t } = useMarketplace();

  return (
    <footer className="border-t border-slate-200 bg-slate-50/70 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="font-display text-base font-extrabold tracking-tight text-slate-900">
            AD RACE
          </span>
          <p className="mt-1 text-xs text-slate-500">
            © {new Date().getFullYear()} AD RACE. {t.footer.tagline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              {t.nav.leaderboard}
            </Link>
            <Link href="/explore" className="hover:text-slate-900 transition-colors">
              {t.footer.ads}
            </Link>
            <Link href="/auction" className="hover:text-slate-900 transition-colors">
              {t.nav.auction}
            </Link>
            <Link href="/missions" className="hover:text-slate-900 transition-colors">
              {t.nav.missions}
            </Link>
            <Link href="/my-ads" className="hover:text-slate-900 transition-colors">
              {t.nav.myAds}
            </Link>
            <Link href="/profile" className="hover:text-slate-900 transition-colors">
              {t.footer.settings}
            </Link>
            <Link href="/rules" className="hover:text-slate-900 transition-colors">
              {t.footer.rules}
            </Link>
            {isAdmin && (
              <Link href="/admin" className="text-violet-700 hover:text-violet-900 font-semibold">
                {t.footer.adminPanel}
              </Link>
            )}
          </nav>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  );
}
