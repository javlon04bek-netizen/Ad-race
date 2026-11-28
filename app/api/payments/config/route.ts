import { NextResponse } from 'next/server';

export async function GET() {
  const trc20Address = (process.env.PLATFORM_TRC20_ADDRESS || '').trim();
  const bybitUid = (process.env.PLATFORM_BYBIT_UID || '').trim();
  const tronGridConfigured = Boolean((process.env.TRONGRID_API_KEY || '').trim());

  return NextResponse.json({
    currency: 'USD',
    usdtContract: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    network: 'TRON (TRC20)',
    envTrc20AddressConfigured: Boolean(trc20Address),
    envTrc20Address: trc20Address || undefined,
    envBybitUid: bybitUid || undefined,
    tronGridApiKeyConfigured: tronGridConfigured,
  });
}
