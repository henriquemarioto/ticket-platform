import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { EventCategory, Prisma, type User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/services/errors";
import { buildDemoEvents } from "@/lib/demo/events-catalog";
import { DEMO_USERS, resetDemoData } from "@/lib/demo/reset-demo-data";
import { GET as keepAliveRoute } from "@/app/api/cron/keep-alive/route";
import { GET as resetDemoRoute } from "@/app/api/cron/reset-demo/route";
import { getBrasiliaDateKey } from "@/lib/utils/date-formatters";
import { proxy } from "@/proxy";
import { cleanupUsers, createEvent, createGeneralSector, createUser } from "./helpers";

// A rota sempre recebe o mock: a renovação real só roda aqui dentro de uma transação desfeita.
vi.mock("@/lib/demo/reset-demo-data", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/demo/reset-demo-data")>()),
  resetDemoData: vi.fn(),
}));

const { resetDemoData: realResetDemoData } = await vi.importActual<typeof import("@/lib/demo/reset-demo-data")>(
  "@/lib/demo/reset-demo-data"
);

const DEMO_EVENT_COUNT = 40;

class Rollback extends Error {}

async function inRolledBackTransaction(action: (tx: Prisma.TransactionClient) => Promise<void>) {
  await expect(
    prisma.$transaction(
      async (tx) => {
        await action(tx);
        throw new Rollback();
      },
      { maxWait: 10_000, timeout: 25_000 }
    )
  ).rejects.toBeInstanceOf(Rollback);
}

async function snapshot() {
  const byId = { select: { id: true, updatedAt: true }, orderBy: { id: "asc" } } as const;
  return {
    users: await prisma.user.findMany(byId),
    events: await prisma.event.findMany(byId),
    sectors: await prisma.sector.findMany(byId),
    seats: await prisma.seat.findMany(byId),
    reservations: await prisma.reservation.findMany(byId),
    orders: await prisma.order.findMany(byId),
    tickets: await prisma.ticket.findMany(byId),
    gatekeepers: await prisma.eventGatekeeper.count(),
    validationLogs: await prisma.ticketValidationLog.count(),
  };
}

describe("Renovação dos dados de demonstração (UC31)", () => {
  let visitor: User;

  beforeAll(async () => {
    visitor = await createUser("ORGANIZER");
    const event = await createEvent(visitor.id);
    await createGeneralSector(event.id, 10);
  });

  afterAll(cleanupUsers);

  it("deixa só os dados de demonstração, com ids estáveis, e o rollback preserva os dados anteriores", async () => {
    const before = await snapshot();

    await inRolledBackTransaction(async (tx) => {
      const first = await realResetDemoData(tx);
      const firstIds = (await tx.event.findMany({ select: { id: true } })).map(({ id }) => id).sort();
      expect(first.events).toBe(DEMO_EVENT_COUNT);
      expect(first.removedUsers).toBeGreaterThanOrEqual(1);

      expect(await realResetDemoData(tx)).toEqual({ events: DEMO_EVENT_COUNT, removedUsers: 0 });

      const users = await tx.user.findMany();
      expect(users.map(({ email }) => email).sort()).toEqual(DEMO_USERS.map(({ email }) => email).sort());
      expect(await tx.user.findUnique({ where: { id: visitor.id } })).toBeNull();

      const events = await tx.event.findMany({ include: { gatekeepers: true, sectors: { include: { seats: true } } } });
      expect(events.map(({ id }) => id).sort()).toEqual(firstIds);
      expect(firstIds).toHaveLength(DEMO_EVENT_COUNT);
      expect(firstIds).toContain("demo-festival-indie-rock");

      for (const event of events) {
        expect(event.eventDate.getTime()).toBeGreaterThan(Date.now());
        expect(event.gatekeepers).toHaveLength(1);
        expect(event.sectors.length).toBeGreaterThan(0);

        for (const sector of event.sectors) {
          expect(sector.availableCapacity).toBe(sector.totalCapacity);
          const available = sector.seats.filter(({ status }) => status === "AVAILABLE");
          expect(available).toHaveLength(sector.type === "NUMBERED_SEATS" ? sector.totalCapacity : 0);
        }
      }
    });

    expect(await snapshot()).toEqual(before);
  });

  it("o catálogo é variado, sem ids nem fotos repetidos", () => {
    const events = buildDemoEvents(new Date());
    const countByCategory = (category: EventCategory) => events.filter((event) => event.category === category).length;

    expect(new Set(events.map(({ id }) => id)).size).toBe(DEMO_EVENT_COUNT);
    expect(new Set(events.map(({ bannerUrl }) => bannerUrl)).size).toBe(DEMO_EVENT_COUNT);
    expect(new Set(events.map(({ eventDate }) => getBrasiliaDateKey(eventDate).slice(0, 7))).size).toBeGreaterThanOrEqual(4);

    for (const category of Object.values(EventCategory)) {
      expect(countByCategory(category), category).toBeGreaterThanOrEqual(8);
    }
    for (const { id, description } of events) {
      expect(description.length, id).toBeGreaterThanOrEqual(300);
    }
  });

  it("chave estrangeira de dado apagado vira 409 DEMO_DATA_RESET", async () => {
    const error = await createEvent("conta-apagada").catch((e: unknown) => e);
    const response = handleApiError(error, "Teste");

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "DEMO_DATA_RESET" });
  });

  it.each(["00:00", "04:30", "13:15", "23:59"])(
    "renovado às %s de Brasília, ainda há eventos à venda com portões abertos 73h depois",
    (time) => {
      const now = new Date(`2026-03-10T${time}:00-03:00`);
      const later = new Date(now.getTime() + 73 * 60 * 60 * 1000);
      const open = buildDemoEvents(now).filter((event) => event.entryStartTime <= later && later < event.eventDate);
      const sectorTypes = open.flatMap(({ sectors }) => sectors.map(({ type }) => type));

      expect(open.length).toBeGreaterThanOrEqual(4);
      expect(sectorTypes).toContain("NUMBERED_SEATS");
      expect(sectorTypes).toContain("GENERAL_ADMISSION");
    }
  );

  describe("GET /api/cron/keep-alive", () => {
    const url = "http://localhost:3000/api/cron/keep-alive";
    const expiredKey = "teste-keep-alive:vencido";
    const validKey = "teste-keep-alive:valido";
    const keys = { key: { in: [expiredKey, validKey] } };
    const remainingKeys = async () =>
      (await prisma.rateLimit.findMany({ where: keys, orderBy: { key: "asc" } })).map(({ key }) => key);

    beforeEach(async () => {
      vi.stubEnv("CRON_SECRET", "segredo-de-teste");
      await prisma.rateLimit.deleteMany({ where: keys });
      await prisma.rateLimit.createMany({
        data: [
          { key: expiredKey, count: 1, expiresAt: new Date(Date.now() - 60_000) },
          { key: validKey, count: 1, expiresAt: new Date(Date.now() + 60 * 60_000) },
        ],
      });
    });

    afterEach(async () => {
      vi.unstubAllEnvs();
      await prisma.rateLimit.deleteMany({ where: keys });
    });

    it("responde 401 sem o segredo e não apaga nada", async () => {
      expect((await keepAliveRoute(new Request(url))).status).toBe(401);
      expect(await remainingKeys()).toEqual([validKey, expiredKey]);
    });

    it("apaga só os contadores vencidos com o segredo correto", async () => {
      const response = await keepAliveRoute(
        new Request(url, { headers: { authorization: "Bearer segredo-de-teste" } })
      );
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.removedCounters).toBeGreaterThanOrEqual(1);
      expect(await remainingKeys()).toEqual([validKey]);
    });
  });

  describe("GET /api/cron/reset-demo", () => {
    const url = "http://localhost:3000/api/cron/reset-demo";
    const call = (authorization?: string) =>
      resetDemoRoute(new Request(url, { headers: authorization ? { authorization } : undefined }));

    beforeEach(() => {
      vi.stubEnv("CRON_SECRET", "segredo-de-teste");
      vi.mocked(resetDemoData).mockReset().mockResolvedValue({ events: DEMO_EVENT_COUNT, removedUsers: 3 });
    });

    afterEach(() => vi.unstubAllEnvs());

    it.each([undefined, "Bearer errado", "Bearer segredo-de-testX", "segredo-de-teste"])(
      "responde 401 com Authorization %s",
      async (authorization) => {
        expect((await call(authorization)).status).toBe(401);
        expect(resetDemoData).not.toHaveBeenCalled();
      }
    );

    it("responde 401 quando CRON_SECRET não está configurado", async () => {
      vi.stubEnv("CRON_SECRET", "");
      expect((await call("Bearer ")).status).toBe(401);
      expect((await call("Bearer undefined")).status).toBe(401);
      expect(resetDemoData).not.toHaveBeenCalled();
    });

    it("executa a renovação com o segredo correto", async () => {
      const response = await call("Bearer segredo-de-teste");

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ success: true, events: DEMO_EVENT_COUNT, removedUsers: 3 });
      expect(resetDemoData).toHaveBeenCalledOnce();
    });

    it("o proxy deixa a chamada sem sessão chegar à rota", async () => {
      const response = await proxy(new NextRequest(url));
      expect(response.headers.get("x-middleware-next")).toBe("1");
    });
  });
});
