import { NextRequest, NextResponse } from 'next/server';

const BLOCKED_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '169.254.169.254', '[::1]']);

function isPrivateIp(hostname: string): boolean {
  if (BLOCKED_HOSTS.has(hostname.toLowerCase())) return true;
  if (/^10\./.test(hostname)) return true;
  if (/^192\.168\./.test(hostname)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)) return true;
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { url?: string };
    const raw = typeof body.url === 'string' ? body.url.trim() : '';
    if (!raw) {
      return NextResponse.json({ valid: false, error: 'URL kiritilmadi.' }, { status: 400 });
    }

    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return NextResponse.json(
        { valid: false, error: 'Faqat http:// yoki https:// havolalariga ruxsat beriladi.' },
        { status: 400 }
      );
    }

    if (isPrivateIp(parsed.hostname) || !parsed.hostname.includes('.')) {
      return NextResponse.json(
        { valid: false, error: 'Ichki yoki yaroqsiz domen manzili.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      normalizedUrl: parsed.toString(),
      hostname: parsed.hostname,
    });
  } catch {
    return NextResponse.json({ valid: false, error: 'URL formati noto‘g‘ri.' }, { status: 400 });
  }
}
