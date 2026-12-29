import { createHmac } from "crypto";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/services/errors";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const LIMITS = {
  login: { max: 20, windowMs: 10 * MINUTE },
  register: { max: 5, windowMs: HOUR },
  createEvent: { max: 10, windowMs: HOUR },
  updateEvent: { max: 30, windowMs: HOUR },
  createGatekeeper: { max: 10, windowMs: HOUR },
  reserve: { max: 20, windowMs: 10 * MINUTE },
  checkout: { max: 20, windowMs: 10 * MINUTE },
  catalogSearch: { max: 30, windowMs: MINUTE },
  gateValidation: { max: 120, windowMs: MINUTE },
};

export type RateLimitAction = keyof typeof LIMITS;

/** O banco guarda só o HMAC do IP (UC31, RN03). */
export function getRateLimitKey(action: RateLimitAction, ip: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not defined");
  return `${action}:${createHmac("sha256", secret).update(ip).digest("hex")}`;
}

/** Sem x-forwarded-for não há limite, o que só ocorre fora de um servidor HTTP (UC31, RN04). */
export async function enforceRateLimit(request: Request, action: RateLimitAction): Promise<void> {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!ip) return;

  const { max, windowMs } = LIMITS[action];
  const now = new Date();
  const windowEnd = new Date(now.getTime() + windowMs);

  const [{ count, expiresAt }] = await prisma.$queryRaw<Array<{ count: number; expiresAt: Date }>>`
    INSERT INTO "rate_limits" ("key", "count", "expiresAt")
    VALUES (${getRateLimitKey(action, ip)}, 1, ${windowEnd})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rate_limits"."expiresAt" <= ${now} THEN 1 ELSE "rate_limits"."count" + 1 END,
      "expiresAt" = CASE WHEN "rate_limits"."expiresAt" <= ${now} THEN EXCLUDED."expiresAt" ELSE "rate_limits"."expiresAt" END
    RETURNING "count", "expiresAt"
  `;

  if (count <= max) return;

  const retryAfterSeconds = Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / 1000));
  const minutes = Math.ceil(retryAfterSeconds / 60);
  throw new ServiceError(
    `Muitas tentativas. Tente de novo em ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`,
    429,
    "RATE_LIMITED",
    { retryAfterSeconds }
  );
}
