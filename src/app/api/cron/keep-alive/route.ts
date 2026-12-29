import { NextResponse } from "next/server";
import { assertCronRequest } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/services/errors";

export async function GET(request: Request) {
  try {
    assertCronRequest(request);

    const { count } = await prisma.rateLimit.deleteMany({ where: { expiresAt: { lte: new Date() } } });

    return NextResponse.json({ success: true, removedCounters: count });
  } catch (error) {
    return handleApiError(error, "KeepAliveRoute", "Erro interno no servidor ao limpar os contadores.");
  }
}
