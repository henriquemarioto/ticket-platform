import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { POST as createEventRoute } from "@/app/api/events/route";
import { PUT as updateEventRoute } from "@/app/api/events/[id]/route";
import { PATCH as updateStatusRoute } from "@/app/api/events/[id]/status/route";
import {
  GET as listGatekeepersRoute,
  POST as assignGatekeeperRoute,
} from "@/app/api/events/[id]/gatekeepers/route";
import { DELETE as removeGatekeeperRoute } from "@/app/api/events/[id]/gatekeepers/[gatekeeperId]/route";
import { GET as analyticsRoute } from "@/app/api/organizer/analytics/route";
import { GET as gateEventsRoute } from "@/app/api/gate/events/route";
import { GET as tmdbRoute } from "@/app/api/external-catalog/tmdb/route";
import { GET as ticketmasterRoute } from "@/app/api/external-catalog/ticketmaster/route";
import { cleanupUsers, createEvent, createUser, loginAs } from "./helpers";

describe("Identidade exclusivamente pela sessão (ADR 0011)", () => {
  let owner: User;
  let otherOrganizer: User;
  let customer: User;
  let gatekeeper: User;
  let eventId: string;

  beforeAll(async () => {
    owner = await createUser("ORGANIZER");
    otherOrganizer = await createUser("ORGANIZER");
    customer = await createUser("CUSTOMER");
    gatekeeper = await createUser("GATEKEEPER");
    eventId = (await createEvent(owner.id)).id;
  });

  afterAll(cleanupUsers);

  const request = (method: string, forged: User, body?: unknown) =>
    new NextRequest("http://localhost:3000/api/test?query=a&keyword=a", {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-user-id": forged.id,
        "x-user-role": forged.role,
        "x-user-email": forged.email,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  const params = <T extends object>(value: T) => ({ params: Promise.resolve(value) });

  const organizerRoutes: Array<[string, (forged: User) => Promise<Response>]> = [
    ["POST /api/events", (u) => createEventRoute(request("POST", u, {}))],
    ["PUT /api/events/[id]", (u) => updateEventRoute(request("PUT", u, {}), params({ id: eventId }))],
    [
      "PATCH /api/events/[id]/status",
      (u) => updateStatusRoute(request("PATCH", u, { status: "CLOSED" }), params({ id: eventId })),
    ],
    ["GET gatekeepers", (u) => listGatekeepersRoute(request("GET", u), params({ id: eventId }))],
    [
      "POST gatekeepers",
      (u) => assignGatekeeperRoute(request("POST", u, { name: "Portão" }), params({ id: eventId })),
    ],
    [
      "DELETE gatekeepers",
      (u) =>
        removeGatekeeperRoute(request("DELETE", u), params({ id: eventId, gatekeeperId: gatekeeper.id })),
    ],
    ["GET /api/organizer/analytics", (u) => analyticsRoute(request("GET", u))],
    ["GET tmdb", (u) => tmdbRoute(request("GET", u))],
    ["GET ticketmaster", (u) => ticketmasterRoute(request("GET", u))],
  ];

  it.each(organizerRoutes)("%s ignora cabeçalhos forjados sem sessão (401)", async (_name, call) => {
    await loginAs(null);
    expect((await call(owner)).status).toBe(401);
  });

  it.each(organizerRoutes)("%s recusa cliente que forja papel de organizador (403)", async (_name, call) => {
    await loginAs(customer);
    expect((await call(owner)).status).toBe(403);
  });

  it("recusa a portaria sem sessão e com papel errado", async () => {
    await loginAs(null);
    expect((await gateEventsRoute()).status).toBe(401);
    await loginAs(customer);
    expect((await gateEventsRoute()).status).toBe(403);
  });

  it("não deixa outro organizador alterar o evento, mesmo forjando o dono", async () => {
    await loginAs(otherOrganizer);
    const res = await updateStatusRoute(
      request("PATCH", owner, { status: "CLOSED" }),
      params({ id: eventId })
    );
    expect(res.status).toBe(403);
    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.status).toBe("PUBLISHED");
  });
});
