import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import type { EventStatus, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { GET as listEventsRoute, POST as createEventRoute } from "@/app/api/events/route";
import { GET as getEventRoute, PUT as updateEventRoute } from "@/app/api/events/[id]/route";
import { POST as assignGatekeeperRoute } from "@/app/api/events/[id]/gatekeepers/route";
import { GET as getSeatsRoute } from "@/app/api/events/[id]/seats/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import CheckoutPage from "@/app/(customer)/checkout/page";
import ShareTicketPage from "@/app/(customer)/tickets/share/[token]/page";
import CheckoutSuccessPage from "@/app/(customer)/checkout/success/page";
import { getApprovedOrder, processCheckout } from "@/services/checkout.service";
import { getOrganizerAnalytics, listPublicEvents, updateEventStatus } from "@/services/event.service";
import { reserveGeneralAdmission, reserveNumberedSeats } from "@/services/reservation.service";
import { cancelCustomerTicket, listCustomerTickets } from "@/services/ticket.service";
import { generateSharePasscode } from "@/lib/crypto";
import { getBrasiliaDateKey } from "@/lib/utils/date-formatters";
import {
  cleanupUsers,
  createEvent,
  createGeneralSector,
  createNumberedSector,
  createUser,
  expireReservation,
  hoursFromNow,
  jsonRequest,
  loginAs,
} from "./helpers";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("APIs públicas e entrada de dados (Task 5.8)", () => {
  let organizer: User;
  let customer: User;
  let otherCustomer: User;
  const eventIds = {} as Record<EventStatus, string>;

  beforeAll(async () => {
    organizer = await createUser("ORGANIZER");
    customer = await createUser("CUSTOMER");
    otherCustomer = await createUser("CUSTOMER");
    for (const status of ["DRAFT", "PUBLISHED", "CLOSED", "FINISHED", "CANCELLED"] as const) {
      eventIds[status] = (await createEvent(organizer.id, { status })).id;
      await createGeneralSector(eventIds[status], 10);
    }
  });

  afterAll(cleanupUsers);

  const list = (query: string) =>
    listEventsRoute(new NextRequest(`http://localhost:3000/api/events?${query}`));

  const listIds = async (query: string) => {
    const res = await list(query);
    expect(res.status).toBe(200);
    const body: { events: Array<{ id: string }> } = await res.json();
    return body.events.map((e) => e.id);
  };

  it.each(["", "status=DRAFT", "status=CANCELLED", "status=INEXISTENTE"])(
    "lista apenas eventos publicados com ?%s",
    async (query) => {
      const ids = await listIds(query);
      expect(ids).toContain(eventIds.PUBLISHED);
      for (const status of ["DRAFT", "CLOSED", "FINISHED", "CANCELLED"] as const) {
        expect(ids).not.toContain(eventIds[status]);
      }
    }
  );

  it.each([
    "startDate=ontem",
    "endDate=2026-13-45",
    "category=CIRCO",
    "categories=SHOW,CIRCO",
    "minPrice=abc",
    "maxPrice=-1",
    "minPrice=100&maxPrice=50",
    "sort=aleatorio",
  ])("responde 400 para filtro inválido: %s", async (query) => {
    expect((await list(query)).status).toBe(400);
  });

  it("inclui o dia final inteiro no horário de Brasília", async () => {
    const day = getBrasiliaDateKey(hoursFromNow(24 * 5));
    const lateNight = await createEvent(organizer.id, { eventDate: new Date(`${day}T23:30:00-03:00`) });
    await createGeneralSector(lateNight.id, 10);

    const midnight = new Date(`${day}T00:00:00-03:00`).getTime();
    const previousDay = getBrasiliaDateKey(midnight - 1);
    const nextDay = getBrasiliaDateKey(midnight + 24 * 60 * 60 * 1000);
    expect(await listIds(`startDate=${day}&endDate=${day}`)).toContain(lateNight.id);
    expect(await listIds(`endDate=${previousDay}`)).not.toContain(lateNight.id);
    expect(await listIds(`startDate=${nextDay}`)).not.toContain(lateNight.id);
  });

  it("não lista eventos que já começaram, mesmo com data inicial no passado", async () => {
    const started = await createEvent(organizer.id, { eventDate: hoursFromNow(-2) });
    expect(await listIds("startDate=2020-01-01")).not.toContain(started.id);
  });

  it("esconde rascunhos e cancelados por id público", async () => {
    await loginAs(null);
    for (const status of ["DRAFT", "CANCELLED"] as const) {
      const id = eventIds[status];
      expect((await getEventRoute(new NextRequest("http://localhost/x"), params(id))).status).toBe(404);
      expect((await getSeatsRoute(new NextRequest("http://localhost/x"), params(id))).status).toBe(404);
    }
    const closed = await getEventRoute(new NextRequest("http://localhost/x"), params(eventIds.CLOSED));
    expect(closed.status).toBe(200);
  });

  it("mostra a reserva só para o dono, sem identificar terceiros", async () => {
    const event = await createEvent(organizer.id);
    const sector = await createNumberedSector(event.id, 2);
    const { reservationId } = await reserveNumberedSeats({
      userId: customer.id,
      eventId: event.id,
      sectorId: sector.id,
      seatIds: [sector.seats[0].id],
    });

    const seatsAs = async (user: User | null) => {
      await loginAs(user);
      const res = await getSeatsRoute(new NextRequest("http://localhost/x"), params(event.id));
      const text = await res.text();
      expect(text).not.toContain("reservedById");
      expect(text).not.toContain(customer.id);
      return JSON.parse(text).sectors[0].seats;
    };

    expect((await seatsAs(customer))[0]).toMatchObject({ status: "RESERVED", isMine: true, reservationId });
    for (const viewer of [otherCustomer, null]) {
      const [seat] = await seatsAs(viewer);
      expect(seat).toMatchObject({ status: "RESERVED", isMine: false });
      expect(seat).not.toHaveProperty("reservationId");
    }
  });

  it("responde 400 para fileiras repetidas e JSON malformado", async () => {
    await loginAs(organizer);
    const payload = {
      title: "Evento novo",
      description: "A".repeat(300),
      category: "THEATER",
      bannerUrl: "",
      locationName: "Teatro",
      street: "Rua",
      number: "1",
      neighborhood: "Centro",
      city: "São Paulo, SP",
      eventDate: hoursFromNow(48).toISOString(),
      entryStartTime: hoursFromNow(47).toISOString(),
      externalId: "tmdb_105",
      sectors: [{ name: "Plateia", type: "NUMBERED_SEATS", price: 50, rows: ["A", "a "], seatsPerRow: 2 }],
    };
    const post = (body: unknown) => createEventRoute(new NextRequest(jsonRequest("/api/events", "POST", body)));

    expect((await post(payload)).status).toBe(400);

    const malformed = new NextRequest("http://localhost:3000/api/events", { method: "POST", body: "{" });
    expect((await createEventRoute(malformed)).status).toBe(400);

    payload.sectors[0].rows = ["A", "B"];
    const created = await post(payload);
    expect(created.status).toBe(201);
    expect((await created.json()).event.externalId).toBe("tmdb_105");
  });

  it("normaliza e-mail no cadastro, no login e na portaria", async () => {
    const local = `Pessoa.${Date.now()}`;
    const credentials = { email: ` ${local}@Example.com `, password: "Senha123!" };
    const registered = await registerRoute(
      new NextRequest(
        jsonRequest("/api/auth/register", "POST", {
          ...credentials,
          name: "Pessoa Teste",
          confirmPassword: "Senha123!",
        })
      )
    );
    expect(registered.status).toBe(201);
    const normalized = `${local}@Example.com`.toLowerCase();
    const user = await prisma.user.findUniqueOrThrow({ where: { email: normalized } });

    const login = (returnUrl?: unknown) =>
      loginRoute(jsonRequest("/api/auth/login", "POST", { ...credentials, returnUrl }));
    expect((await login()).status).toBe(200);

    for (const returnUrl of ["https://mal.example", "//mal.example", "/\\mal.example", "javascript:alert(1)", 42]) {
      const body = await (await login(returnUrl)).json();
      expect(body.data.redirectUrl).toBe("/");
    }
    const internal = await (await login("/checkout?reservationId=1")).json();
    expect(internal.data.redirectUrl).toBe("/checkout?reservationId=1");
    await prisma.user.delete({ where: { id: user.id } });

    const gateEmail = `Portao.${Date.now()}@Example.com`;
    await loginAs(organizer);
    const response = await assignGatekeeperRoute(
      new NextRequest(
        jsonRequest("/api/events/id/gatekeepers", "POST", {
          name: "Portão",
          email: gateEmail,
          password: "Senha123!",
          autoGenerate: false,
        })
      ),
      params(eventIds.PUBLISHED)
    );
    const { gatekeeper } = await response.json();
    expect(gatekeeper.email).toBe(gateEmail.toLowerCase());
    await prisma.user.delete({ where: { id: gatekeeper.id } });
  });

  it("confirma somente pedido aprovado do próprio cliente", async () => {
    const event = await createEvent(organizer.id);
    const sector = await createNumberedSector(event.id, 3);
    const reserve = (index: number) =>
      reserveNumberedSeats({
        userId: customer.id,
        eventId: event.id,
        sectorId: sector.id,
        seatIds: [sector.seats[index].id],
      });
    const checkout = async (index: number, action: "APPROVE" | "REJECT") => {
      const { reservationId } = await reserve(index);
      return processCheckout({
        reservationId,
        action,
        customerId: customer.id,
        paymentMethod: "SIMULATED_PIX",
      });
    };
    const approved = await checkout(0, "APPROVE");
    const rejected = await checkout(1, "REJECT");

    expect(await getApprovedOrder(approved.orderId, customer.id)).toMatchObject({ id: approved.orderId });
    expect(await getApprovedOrder(approved.orderId, otherCustomer.id)).toBeNull();
    expect(await getApprovedOrder(rejected.orderId, customer.id)).toBeNull();
    expect(await getApprovedOrder("inexistente", customer.id)).toBeNull();

    const renderPage = async (user: User, orderId: string) => {
      await loginAs(user);
      return renderToStaticMarkup(
        await CheckoutSuccessPage({ searchParams: Promise.resolve({ orderId }) })
      );
    };
    expect(await renderPage(customer, approved.orderId)).toContain("Compra confirmada");
    expect(await renderPage(otherCustomer, approved.orderId)).toContain("Pedido não encontrado");
  });

  it("agrupa as vendas pelo dia de Brasília", async () => {
    const seller = await createUser("ORGANIZER");
    const event = await createEvent(seller.id);
    const sector = await createNumberedSector(event.id, 1);
    const { reservationId } = await reserveNumberedSeats({
      userId: customer.id,
      eventId: event.id,
      sectorId: sector.id,
      seatIds: [sector.seats[0].id],
    });
    await processCheckout({
      reservationId,
      action: "APPROVE",
      customerId: customer.id,
      paymentMethod: "SIMULATED_PIX",
    });
    const yesterday = getBrasiliaDateKey(hoursFromNow(-24));
    await prisma.ticket.updateMany({
      where: { eventId: event.id },
      data: { createdAt: new Date(`${yesterday}T23:30:00-03:00`) },
    });

    const { salesTimeline } = await getOrganizerAnalytics(seller.id, event.id);
    expect(salesTimeline.map((d) => d.date).at(-1)).toBe(getBrasiliaDateKey(new Date()));
    expect(salesTimeline.find((d) => d.date === yesterday)?.tickets).toBe(1);
  });

  it.each(["q=%00", "city=%00", "endDate=9999-12-31", "startDate=0000-01-01"])(
    "responde 400 para ?%s",
    async (query) => expect((await list(query)).status).toBe(400)
  );

  it("responde 400 quando um texto gravado traz caractere nulo", async () => {
    const response = await registerRoute(
      new NextRequest(
        jsonRequest("/api/auth/register", "POST", {
          name: "Nome\u0000inválido",
          email: `nulo-${Date.now()}@example.com`,
          password: "Senha123!",
        })
      )
    );
    expect(response.status).toBe(400);

    const byId = await getEventRoute(
      new NextRequest("http://localhost:3000/api/events/x"),
      params("\u0000")
    );
    expect(byId.status).toBe(400);
  });

  it("libera reservas vencidas antes de montar a vitrine", async () => {
    const event = await createEvent(organizer.id);
    const sector = await createGeneralSector(event.id, 2);
    const reservation = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: sector.id,
      quantity: 2,
    });
    await expireReservation(reservation.id);

    const listed = (await listPublicEvents({})).find(({ id }) => id === event.id);
    expect(listed?.sectors[0].availableCapacity).toBe(2);
  });

  it("mantém a vitrine no ar quando a liberação de vencidas falha", async () => {
    const failure = vi.spyOn(prisma.reservation, "findMany").mockRejectedValue(new Error("falha"));
    try {
      expect((await listPublicEvents({})).length).toBeGreaterThan(0);
      expect(failure).toHaveBeenCalled();
    } finally {
      failure.mockRestore();
    }
  });

  it("não envia ao cliente quem reservou o assento nem o token do ingresso", async () => {
    const event = await createEvent(organizer.id);
    const { id: sectorId, seats } = await createNumberedSector(event.id, 1);
    const seatIds = [seats[0].id];
    const first = await reserveNumberedSeats({ userId: customer.id, eventId: event.id, sectorId, seatIds });
    await processCheckout({
      reservationId: first.reservationId,
      action: "APPROVE",
      customerId: customer.id,
      paymentMethod: "SIMULATED_PIX",
    });
    const ticket = await prisma.ticket.findFirstOrThrow({ where: { eventId: event.id } });
    await cancelCustomerTicket(customer.id, ticket.id);
    const second = await reserveNumberedSeats({ userId: otherCustomer.id, eventId: event.id, sectorId, seatIds });

    const tickets = JSON.stringify(await listCustomerTickets(customer.id));
    await loginAs(otherCustomer);
    const checkout = JSON.stringify(
      await CheckoutPage({ searchParams: Promise.resolve({ reservationId: second.reservationId }) })
    );

    expect(tickets).toContain(ticket.ticketCode);
    expect(checkout).toContain(second.reservationId);
    for (const output of [tickets, checkout]) {
      expect(output).not.toMatch(/reservedById|reservedUntil|secureToken/);
      expect(output).not.toContain(otherCustomer.id);
    }
  });

  it("informa no link público que o evento foi cancelado pelo organizador", async () => {
    const event = await createEvent(organizer.id);
    const sector = await createGeneralSector(event.id, 1);
    const { id } = await reserveGeneralAdmission({ userId: customer.id, sectorId: sector.id, quantity: 1 });
    await processCheckout({
      reservationId: id,
      action: "APPROVE",
      customerId: customer.id,
      paymentMethod: "SIMULATED_PIX",
    });
    const { shareToken } = await prisma.ticket.findFirstOrThrow({ where: { eventId: event.id } });
    await updateEventStatus(organizer.id, event.id, "CANCELLED");

    const html = renderToStaticMarkup(
      await ShareTicketPage({
        params: Promise.resolve({ token: shareToken }),
        searchParams: Promise.resolve({ key: generateSharePasscode(shareToken) }),
      })
    );
    expect(html).toContain("Evento cancelado");
    expect(html).not.toMatch(/titular/i);
  });

  it("aceita na edição a capa já gravada, mas não outra de domínio não permitido", async () => {
    const { id, eventDate, entryStartTime } = await createEvent(organizer.id);
    const legacyBanner = "https://antigo.example/capa.jpg";
    await prisma.event.update({ where: { id }, data: { bannerUrl: legacyBanner } });
    await loginAs(organizer);

    const edit = async (bannerUrl: string) => {
      const body = {
        title: "Evento editado",
        description: "A".repeat(300),
        category: "SHOW",
        bannerUrl,
        locationName: "Casa",
        street: "Rua A",
        number: "1",
        neighborhood: "Centro",
        city: "São Paulo, SP",
        eventDate: eventDate.toISOString(),
        entryStartTime: entryStartTime.toISOString(),
      };
      const request = new NextRequest(jsonRequest(`/api/events/${id}`, "PUT", body));
      return (await updateEventRoute(request, params(id))).status;
    };

    expect(await edit(legacyBanner)).toBe(200);
    expect(await edit("https://outro.example/capa.jpg")).toBe(400);
    expect(await edit("https://images.unsplash.com/photo-1")).toBe(200);
  });
});
