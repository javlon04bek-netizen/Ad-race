'use client';

import React, { useEffect, useState } from 'react';
import { formatCountdown } from '@/lib/i18n';
import { toMillis } from '@/lib/ranking';

export function CountdownTimer({ endsAt }: { endsAt?: unknown }) {
  const targetMs = toMillis(endsAt);
  const [timeLeft, setTimeLeft] = useState(() =>
    targetMs === Number.MAX_SAFE_INTEGER
      ? { hours: '24', minutes: '00', seconds: '00', expired: false }
      : formatCountdown(targetMs)
  );

  useEffect(() => {
    if (targetMs === Number.MAX_SAFE_INTEGER) return;
    const update = () => setTimeLeft(formatCountdown(targetMs));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetMs]);

  if (timeLeft.expired) {
    return (
      <span className="font-mono tabular-nums text-sm font-semibold text-amber-700">
        00:00:00 (Yakunlanmoqda)
      </span>
    );
  }

  return (
    <span className="font-mono tabular-nums text-base sm:text-lg font-bold text-slate-900 tracking-tight">
      {timeLeft.hours}:{timeLeft.minutes}:{timeLeft.seconds}
    </span>
  );
}
