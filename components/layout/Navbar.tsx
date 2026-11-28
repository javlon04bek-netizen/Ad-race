'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export function Navbar() {
  const pathname = usePathname();
  const { firebaseUser, unreadCount, isAdmin, t } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);

  const NAV_ITEMS = [
    { href: '/', label: t.nav.leaderboard },
    { href: '/explore', label: t.nav.explore },
    { href: '/auction', label: t.nav.auction },
    { href: '/missions', label: t.nav.missions },
    { href: '/wallet', label: t.nav.wallet },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          href="/"
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          AD RACE
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'border-blue-600 text-slate-900 font-semibold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href={firebaseUser ? '/dashboard' : '/auth'}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-lg hover:from-blue-700 hover:to-violet-700 transition-all duration-150 whitespace-nowrap shrink-0"
          >
            {firebaseUser
              ? unreadCount > 0
                ? `${t.nav.profile} (${unreadCount})`
                : t.nav.profile
              : t.nav.login}
          </Link>

          <button
            type="button"
            aria-label="Menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500">USD ($)</span>
            <LanguageSwitcher />
          </div>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <Link
              href={firebaseUser ? '/dashboard' : '/auth'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center px-3 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium"
            >
              {firebaseUser ? t.nav.dashboard : t.nav.login}
            </Link>
            <Link
              href={firebaseUser ? '/my-ads/new' : '/rules'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center px-3 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium"
            >
              {firebaseUser ? t.nav.addAd : t.nav.rules}
            </Link>
          </div>
          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-violet-700 bg-violet-50"
            >
              {t.footer.adminPanel}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
