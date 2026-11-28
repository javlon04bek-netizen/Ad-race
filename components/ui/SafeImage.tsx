'use client';

import React, { useState } from 'react';
import { Layers } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  fallbackText?: string;
  className?: string;
}

export function SafeImage({ src, alt, fallbackText, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && src.trim().length > 0 && !failed;

  if (!validSrc) {
    const initials = (fallbackText || alt || 'AD')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('');

    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/70 to-violet-50/70 text-slate-600 select-none ${className}`}
        aria-label={alt}
      >
        <Layers className="w-5 h-5 text-blue-600/70 mb-1" />
        <span className="text-xs font-bold tracking-tight text-slate-700">{initials || 'AD'}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
