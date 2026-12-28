import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resetDemoData } from "@/lib/demo/reset-demo-data";
import { handleApiError, ServiceError } from "@/services/errors";

export const maxDuration = 60;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Compara os hashes, que têm sempre o mesmo tamanho, para não revelar o tamanho do segredo. */
function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return timingSafeEqual(sha256(request.headers.get("authorization") ?? ""), sha256(`Bearer ${secret}`));
}

export async function GET(request: Request) {
  try {
    if (!isAuthorized(request)) throw new ServiceError("Não autorizado", 401);

    const result = await prisma.$transaction(resetDemoData, { maxWait: 10_000, timeout: 50_000 });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return handleApiError(error, "ResetDemoRoute", "Erro interno no servidor ao renovar a demonstração.");
  }
}
