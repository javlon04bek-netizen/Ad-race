import { NextRequest, NextResponse } from 'next/server';

const USDT_TRC20_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function base58DecodeToHex(address: string): string | null {
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) return null;
  const bytes: number[] = [0];
  for (const char of address) {
    const val = BASE58_ALPHABET.indexOf(char);
    if (val < 0) return null;
    let carry = val;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (const char of address) {
    if (char === '1') bytes.push(0);
    else break;
  }
  const full = bytes.reverse();
  if (full.length < 21) return null;
  // TRON address is 21 bytes payload (starts with 0x41) + 4 bytes checksum = 25 bytes
  // EVM 20-byte address is bytes 1..21
  const evm20 = full.slice(1, 21);
  return '0x' + evm20.map((b) => b.toString(16).padStart(2, '0')).join('').toLowerCase();
}

function normalizeHexAddress(raw: string | undefined): string {
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.startsWith('0x') && cleaned.length === 42) return cleaned;
  if (cleaned.startsWith('41') && cleaned.length === 42) return `0x${cleaned.slice(2)}`;
  if (raw.startsWith('T')) return base58DecodeToHex(raw) || '';
  return cleaned;
}

interface TronGridEvent {
  contract_address?: string;
  event_name?: string;
  result?: {
    from?: string;
    to?: string;
    value?: string;
  };
}

interface TronGridTxResponse {
  data?: Array<{
    ret?: Array<{ contractRet?: string }>;
  }>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      method?: 'bybit_trc20' | 'bybit_uid';
      txHash?: string;
      bybitOrderOrUid?: string;
      expectedAmountUsd?: number;
      destinationAddress?: string;
    };

    const method = body.method === 'bybit_uid' ? 'bybit_uid' : 'bybit_trc20';
    const expectedAmount = Number(body.expectedAmountUsd || 0);

    if (!Number.isFinite(expectedAmount) || expectedAmount < 1 || expectedAmount > 1000000) {
      return NextResponse.json(
        { error: 'Invalid deposit amount (must be between $1 and $1,000,000).' },
        { status: 400 }
      );
    }

    if (method === 'bybit_uid') {
      const ref = (body.bybitOrderOrUid || '').trim();
      if (ref.length < 4 || ref.length > 100) {
        return NextResponse.json(
          { error: 'Valid Bybit UID or Internal Transfer ID is required.' },
          { status: 400 }
        );
      }
      return NextResponse.json({
        onChainVerified: false,
        method: 'bybit_uid',
        amountUsd: expectedAmount,
        verificationNote: `Bybit Internal UID transfer (${ref}) queued for admin verification.`,
      });
    }

    const txHash = (body.txHash || '').trim();
    if (!/^[a-fA-F0-9]{64}$/.test(txHash)) {
      return NextResponse.json(
        { error: 'Invalid TRON TxID format. Expected 64 hexadecimal characters.' },
        { status: 400 }
      );
    }

    const serverTrc20 = (process.env.PLATFORM_TRC20_ADDRESS || '').trim();
    const targetTrc20 = serverTrc20 || (body.destinationAddress || '').trim();
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(targetTrc20)) {
      return NextResponse.json(
        { error: 'Platform TRC20 destination wallet address is not configured yet.' },
        { status: 400 }
      );
    }

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (process.env.TRONGRID_API_KEY) {
      headers['TRON-PRO-API-KEY'] = process.env.TRONGRID_API_KEY.trim();
    }

    const explorerUrl = `https://tronscan.org/#/transaction/${txHash}`;

    const [txRes, eventsRes] = await Promise.all([
      fetch(`https://api.trongrid.io/v1/transactions/${txHash}`, {
        headers,
        cache: 'no-store',
      }),
      fetch(`https://api.trongrid.io/v1/transactions/${txHash}/events`, {
        headers,
        cache: 'no-store',
      }),
    ]);

    if (!txRes.ok || !eventsRes.ok) {
      return NextResponse.json({
        onChainVerified: false,
        method: 'bybit_trc20',
        explorerUrl,
        verificationNote: `TronGrid lookup unavailable (HTTP ${txRes.status}/${eventsRes.status}). Queued for manual admin verification via TronScan.`,
      });
    }

    const txData = (await txRes.json()) as TronGridTxResponse;
    const eventsData = (await eventsRes.json()) as { data?: TronGridEvent[] };

    const txSuccess = txData.data?.[0]?.ret?.[0]?.contractRet === 'SUCCESS';
    if (!txSuccess) {
      return NextResponse.json({
        onChainVerified: false,
        method: 'bybit_trc20',
        explorerUrl,
        verificationNote:
          'Transaction not confirmed as SUCCESS on TRON mainnet yet. Queued for manual check.',
      });
    }

    const expectedRecipientHex = normalizeHexAddress(targetTrc20);
    const events = eventsData.data || [];

    const matchingTransfer = events.find((ev) => {
      const isUsdt =
        ev.contract_address === USDT_TRC20_CONTRACT ||
        normalizeHexAddress(ev.contract_address) === normalizeHexAddress(USDT_TRC20_CONTRACT);
      const isTransfer = ev.event_name === 'Transfer';
      const toHex = normalizeHexAddress(ev.result?.to);
      return isUsdt && isTransfer && Boolean(expectedRecipientHex) && toHex === expectedRecipientHex;
    });

    if (!matchingTransfer) {
      return NextResponse.json(
        {
          error:
            'No matching USDT (TRC20) transfer to the platform wallet address was found in this TxID.',
          explorerUrl,
        },
        { status: 400 }
      );
    }

    const rawValue = Number(matchingTransfer.result?.value || '0');
    const onChainAmountUsd = Math.round((rawValue / 1_000_000) * 100) / 100;

    if (!Number.isFinite(onChainAmountUsd) || onChainAmountUsd < 1) {
      return NextResponse.json(
        { error: 'On-chain USDT transfer amount must be at least $1.00.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      onChainVerified: true,
      method: 'bybit_trc20',
      onChainAmountUsd,
      onChainSender: matchingTransfer.result?.from || '',
      recipientAddress: targetTrc20,
      explorerUrl,
      verificationNote: `TronGrid verified: $${onChainAmountUsd.toFixed(2)} USDT (TRC20) confirmed on-chain.`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        onChainVerified: false,
        verificationNote:
          err instanceof Error
            ? `Verification network fallback: ${err.message}`
            : 'Verification fallback: queued for manual review.',
      },
      { status: 200 }
    );
  }
}
