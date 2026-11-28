'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { LANGUAGE_OPTIONS } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useMarketplace();

  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700">
      <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
        className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {compact ? opt.short : `${opt.short} · ${opt.label}`}
          </option>
        ))}
      </select>
    </div>
  );
}
