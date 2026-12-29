import { randomUUID } from "crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { User } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEMO_GATEKEEPER_EMAIL, isDemoEvent } from "@/lib/demo/demo-lock";
import { buildDemoEvents } from "@/lib/demo/events-catalog";
import { getRateLimitKey } from "@/lib/rate-limit";
import { PUT as updateEventRoute } from "@/app/api/events/[id]/route";
import { PATCH as updateStatusRoute } from "@/app/api/events/[id]/status/route";
import { DELETE as removeGatekeeperRoute } from "@/app/api/events/[id]/gatekeepers/[gatekeeperId]/route";
import { cleanupUsers, createEvent, createUser, hoursFromNow, jsonRequest, loginAs } from "./helpers";

const LOCKED = { code: "DEMO_EVENT_LOCKED" };

const updateData = {
  title: "Título alterado",
  description: "B".repeat(300),
  category: "SHOW",
  bannerUrl: "",
  locationName: "Local",
  street: "Rua Augusta",
  number: "1",
  neighborhood: "Centro",
  city: "São Paulo, SP",
  eventDate: hoursFromNow(48).toISOString(),
  entryStartTime: hoursFromNow(47).toISOString(),
};

const context = <T extends object>(params: T) => ({ params: Promise.resolve(params) });

const request = (method: string, body?: unknown, ip?: string) =>
  new NextRequest(jsonRequest("/api/events", method, body, ip ? { "x-forwarded-for": ip } : undefined));

const edit = (id: string, ip?: string) => updateEventRoute(request("PUT", updateData, ip), context({ id }));

const changeStatus = (id: string, ip?: string) =>
  updateStatusRoute(request("PATCH", { status: "CLOSED" }, ip), context({ id }));

const removeGatekeeper = (id: string, gatekeeperId: string) =>
  removeGatekeeperRoute(request("DELETE"), context({ id, gatekeeperId }));

describe("Eventos de demonstração protegidos (UC31, RN14)", () => {
  let organizer: User;
  let demoEventId: string;
  let regularEventId: string;
  let officialGatekeeperId: string;
  let createdOfficialGatekeeper = false;
  const rateLimitKeys: string[] = [];

  beforeAll(async () => {
    organizer = await createUser("ORGANIZER");
    demoEventId = (await createEvent(organizer.id, { id: `demo-teste-${randomUUID()}` })).id;
    regularEventId = (await createEvent(organizer.id)).id;

    const existing = await prisma.user.findUnique({ where: { email: DEMO_GATEKEEPER_EMAIL } });
    createdOfficialGatekeeper = !existing;
    const official =
      existing ??
      (await prisma.user.create({
        data: { name: "Portaria", email: DEMO_GATEKEEPER_EMAIL, passwordHash: "hash", role: "GATEKEEPER" },
      }));
    officialGatekeeperId = official.id;
  });

  beforeEach(() => loginAs(organizer));

  afterAll(async () => {
    await loginAs(null);
    await prisma.rateLimit.deleteMany({ where: { key: { in: rateLimitKeys } } });
    await cleanupUsers();
    if (createdOfficialGatekeeper) await prisma.user.delete({ where: { id: officialGatekeeperId } });
  });

  const linkGatekeeper = (eventId: string, gatekeeperId: string) =>
    prisma.eventGatekeeper.create({ data: { eventId, gatekeeperId } });

  const countLinks = (eventId: string, gatekeeperId: string) =>
    prisma.eventGatekeeper.count({ where: { eventId, gatekeeperId } });

  it("reconhece todos os eventos do catálogo", () => {
    expect(buildDemoEvents(new Date()).filter(({ id }) => !isDemoEvent(id))).toEqual([]);
  });

  it.each([
    ["edição", edit],
    ["mudança de status", changeStatus],
  ])("recusa %s e mantém o evento igual", async (_name, action) => {
    const before = await prisma.event.findUniqueOrThrow({ where: { id: demoEventId } });
    const response = await action(demoEventId);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject(LOCKED);
    expect(await prisma.event.findUniqueOrThrow({ where: { id: demoEventId } })).toEqual(before);
  });

  it("quem não é dono continua recebendo FORBIDDEN", async () => {
    await loginAs(await createUser("ORGANIZER"));
    const response = await edit(demoEventId);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "FORBIDDEN" });
  });

  it("não remove o operador oficial de um evento de demonstração", async () => {
    await linkGatekeeper(demoEventId, officialGatekeeperId);
    const response = await removeGatekeeper(demoEventId, officialGatekeeperId);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject(LOCKED);
    expect(await countLinks(demoEventId, officialGatekeeperId)).toBe(1);
  });

  it("remove o operador criado por um visitante", async () => {
    const visitorGatekeeper = await createUser("GATEKEEPER");
    await linkGatekeeper(demoEventId, visitorGatekeeper.id);

    expect((await removeGatekeeper(demoEventId, visitorGatekeeper.id)).status).toBe(200);
    expect(await countLinks(demoEventId, visitorGatekeeper.id)).toBe(0);
  });

  it("não muda o comportamento dos outros eventos", async () => {
    await linkGatekeeper(regularEventId, officialGatekeeperId);

    expect((await edit(regularEventId)).status).toBe(200);
    expect((await changeStatus(regularEventId)).status).toBe(200);
    expect((await removeGatekeeper(regularEventId, officialGatekeeperId)).status).toBe(200);
    expect(await prisma.event.findUniqueOrThrow({ where: { id: regularEventId } })).toMatchObject({
      title: updateData.title,
      status: "CLOSED",
    });
  });

  it("edição e status somam 30 requisições por hora e a 31ª recebe 429", async () => {
    const ip = `teste-${randomUUID()}`;
    rateLimitKeys.push(getRateLimitKey("updateEvent", ip));

    for (let i = 0; i < 30; i++) {
      const response = await (i % 2 ? edit : changeStatus)(demoEventId, ip);
      expect(response.status).toBe(403);
    }
    expect((await edit(demoEventId, ip)).status).toBe(429);
    expect((await changeStatus(demoEventId, ip)).status).toBe(429);
  });
});
