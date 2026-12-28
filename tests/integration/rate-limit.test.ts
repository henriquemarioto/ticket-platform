import { randomUUID } from "crypto";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, getRateLimitKey, type RateLimitAction } from "@/lib/rate-limit";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { hoursFromNow, jsonRequest, runConcurrently } from "./helpers";

const LOGIN_LIMIT = 20;

describe("Limite de requisições por IP (UC31)", () => {
  const createdKeys: string[] = [];

  afterAll(async () => {
    await prisma.rateLimit.deleteMany({ where: { key: { in: createdKeys } } });
  });

  const uniqueIp = (action: RateLimitAction = "login") => {
    const ip = `teste-${randomUUID()}`;
    createdKeys.push(getRateLimitKey(action, ip));
    return ip;
  };

  const loginRequest = (ip?: string) =>
    jsonRequest("/api/auth/login", "POST", {}, ip ? { "x-forwarded-for": `${ip}, 10.0.0.1` } : undefined);

  const fillWindow = (ip: string, expiresAt: Date) =>
    prisma.rateLimit.create({ data: { key: getRateLimitKey("login", ip), count: LOGIN_LIMIT, expiresAt } });

  it("aceita exatamente 20 de 30 requisições simultâneas e não afeta outro IP", async () => {
    const ip = uniqueIp();
    const { succeeded, failedStatuses } = await runConcurrently(30, () => enforceRateLimit(loginRequest(ip), "login"));

    expect(succeeded).toHaveLength(LOGIN_LIMIT);
    expect(failedStatuses).toEqual(Array(10).fill(429));
    await expect(enforceRateLimit(loginRequest(uniqueIp()), "login")).resolves.toBeUndefined();
  });

  it("reinicia a contagem quando a janela vence", async () => {
    const ip = uniqueIp();
    await fillWindow(ip, hoursFromNow(-0.01));

    await expect(enforceRateLimit(loginRequest(ip), "login")).resolves.toBeUndefined();

    const counter = await prisma.rateLimit.findUniqueOrThrow({ where: { key: getRateLimitKey("login", ip) } });
    expect(counter.count).toBe(1);
    expect(counter.expiresAt.getTime()).toBeGreaterThan(hoursFromNow(0.15).getTime());
  });

  it("informa a espera no singular quando falta até um minuto", async () => {
    const ip = uniqueIp();
    await fillWindow(ip, new Date(Date.now() + 30_000));

    await expect(enforceRateLimit(loginRequest(ip), "login")).rejects.toThrow(
      "Muitas tentativas. Tente de novo em 1 minuto."
    );
  });

  it("a rota de login responde 429 com Retry-After", async () => {
    const ip = uniqueIp();
    await fillWindow(ip, new Date(Date.now() + 5 * 60_000));

    const response = await loginRoute(loginRequest(ip));
    const body = await response.json();

    expect(response.status).toBe(429);
    expect(body).toMatchObject({
      code: "RATE_LIMITED",
      error: "Muitas tentativas. Tente de novo em 5 minutos.",
    });
    expect(response.headers.get("Retry-After")).toBe(String(body.retryAfterSeconds));
    expect(body.retryAfterSeconds).toBeGreaterThan(290);
    expect(body.retryAfterSeconds).toBeLessThanOrEqual(300);
  });

  it("não limita sem o cabeçalho x-forwarded-for", async () => {
    const { succeeded } = await runConcurrently(30, () => enforceRateLimit(loginRequest(), "login"));
    expect(succeeded).toHaveLength(30);
  });
});
