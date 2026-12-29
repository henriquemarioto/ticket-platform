import { createHash, timingSafeEqual } from "crypto";
import { ServiceError } from "@/services/errors";

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Compara os hashes, que têm sempre o mesmo tamanho, para não revelar o tamanho do segredo. */
export function assertCronRequest(request: Request): void {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";

  if (!secret || !timingSafeEqual(sha256(authorization), sha256(`Bearer ${secret}`))) {
    throw new ServiceError("Não autorizado", 401);
  }
}
