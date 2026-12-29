import { NextResponse } from "next/server";
import { assertCronRequest } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { resetDemoData } from "@/lib/demo/reset-demo-data";
import { handleApiError } from "@/services/errors";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    assertCronRequest(request);

    const result = await prisma.$transaction(resetDemoData, { maxWait: 10_000, timeout: 50_000 });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return handleApiError(error, "ResetDemoRoute", "Erro interno no servidor ao renovar a demonstração.");
  }
}
