import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { Prisma, type User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/services/errors";
import { DEMO_USERS, resetDemoData } from "@/lib/demo/reset-demo-data";
import { GET as resetDemoRoute } from "@/app/api/cron/reset-demo/route";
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
      expect(first.events).toBe(16);
      expect(first.removedUsers).toBeGreaterThanOrEqual(1);

      expect(await realResetDemoData(tx)).toEqual({ events: 16, removedUsers: 0 });

      const users = await tx.user.findMany();
      expect(users.map(({ email }) => email).sort()).toEqual(DEMO_USERS.map(({ email }) => email).sort());
      expect(await tx.user.findUnique({ where: { id: visitor.id } })).toBeNull();

      const events = await tx.event.findMany({ include: { gatekeepers: true, sectors: { include: { seats: true } } } });
      expect(events.map(({ id }) => id).sort()).toEqual(firstIds);
      expect(firstIds).toHaveLength(16);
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

  it("chave estrangeira de dado apagado vira 409 DEMO_DATA_RESET", async () => {
    const error = await createEvent("conta-apagada").catch((e: unknown) => e);
    const response = handleApiError(error, "Teste");

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "DEMO_DATA_RESET" });
  });

  describe("GET /api/cron/reset-demo", () => {
    const url = "http://localhost:3000/api/cron/reset-demo";
    const call = (authorization?: string) =>
      resetDemoRoute(new Request(url, { headers: authorization ? { authorization } : undefined }));

    beforeEach(() => {
      vi.stubEnv("CRON_SECRET", "segredo-de-teste");
      vi.mocked(resetDemoData).mockReset().mockResolvedValue({ events: 16, removedUsers: 3 });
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
      expect(await response.json()).toEqual({ success: true, events: 16, removedUsers: 3 });
      expect(resetDemoData).toHaveBeenCalledOnce();
    });

    it("o proxy deixa a chamada sem sessão chegar à rota", async () => {
      const response = await proxy(new NextRequest(url));
      expect(response.headers.get("x-middleware-next")).toBe("1");
    });
  });
});
