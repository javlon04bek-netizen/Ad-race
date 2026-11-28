import { NextRequest, NextResponse } from 'next/server';
import { rankAdvertisements, DEFAULT_RANKING_SETTINGS } from '@/lib/ranking';
import type { AdminSettings, Advertisement } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      ads?: Advertisement[];
      highestValidBidInRound?: number;
      settings?: Partial<AdminSettings>;
    };

    if (!Array.isArray(body.ads)) {
      return NextResponse.json(
        { error: 'Reklamalar ro‘yxati noto‘g‘ri yuborildi.' },
        { status: 400 }
      );
    }

    const highestBid =
      typeof body.highestValidBidInRound === 'number' && body.highestValidBidInRound >= 0
        ? body.highestValidBidInRound
        : 0;

    const settings: Partial<AdminSettings> = {
      ...DEFAULT_RANKING_SETTINGS,
      ...(body.settings ?? {}),
    };

    const ranked = rankAdvertisements(body.ads, highestBid, settings);

    return NextResponse.json({
      ranked: ranked.map((ad) => ({
        id: ad.id,
        rank: ad.rank,
        bidScore: ad.computedBidScore,
        taskScore: ad.computedTaskScore,
        totalScore: ad.computedTotalScore,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: 'Reytingni hisoblashda server xatosi yuz berdi.' },
      { status: 500 }
    );
  }
}
