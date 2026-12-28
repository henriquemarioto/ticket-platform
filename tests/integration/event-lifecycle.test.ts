import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { EventStatus, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { processCheckout } from "@/services/checkout.service";
import {
  getOrganizerAnalytics,
  listOrganizerEvents,
  updateEvent,
  updateEventStatus,
} from "@/services/event.service";
import { validateGateTicket } from "@/services/gate.service";
import { reserveGeneralAdmission } from "@/services/reservation.service";
import { cancelCustomerTicket } from "@/services/ticket.service";
import {
  cleanupUsers,
  createEvent,
  createGeneralSector,
  createUser,
  hoursFromNow,
  runConcurrently,
} from "./helpers";

describe("Ciclo de vida do evento (UC10, UC24, UC27)", () => {
  let organizer: User;
  let customer: User;
  let gatekeeper: User;
  let eventId: string;
  let sectorId: string;

  beforeEach(async () => {
    organizer = await createUser("ORGANIZER");
    customer = await createUser("CUSTOMER");
    gatekeeper = await createUser("GATEKEEPER");
    const event = await createEvent(organizer.id, {
      eventDate: hoursFromNow(2),
      entryStartTime: hoursFromNow(-1),
    });
    eventId = event.id;
    sectorId = (await createGeneralSector(eventId, 2, 80)).id;
    await prisma.eventGatekeeper.create({ data: { eventId, gatekeeperId: gatekeeper.id } });
  });

  afterAll(cleanupUsers);

  const buy = async (quantity: number) => {
    const { id } = await reserveGeneralAdmission({ userId: customer.id, sectorId, quantity });
    await processCheckout({
      reservationId: id,
      action: "APPROVE",
      customerId: customer.id,
      paymentMethod: "SIMULATED_PIX",
    });
    return prisma.ticket.findMany({ where: { eventId }, orderBy: { createdAt: "asc" } });
  };

  const checkIn = (ticketCode: string) =>
    validateGateTicket({ gatekeeperId: gatekeeper.id, eventId, ticketCode });

  const getEvent = () => prisma.event.findUniqueOrThrow({ where: { id: eventId } });

  const VALID: Array<[EventStatus, EventStatus]> = [
    ["DRAFT", "PUBLISHED"],
    ["DRAFT", "CANCELLED"],
    ["PUBLISHED", "CLOSED"],
    ["PUBLISHED", "CANCELLED"],
    ["CLOSED", "PUBLISHED"],
    ["CLOSED", "FINISHED"],
    ["CLOSED", "CANCELLED"],
  ];
  const STATUSES: EventStatus[] = ["DRAFT", "PUBLISHED", "CLOSED", "FINISHED", "CANCELLED"];

  it("aplica somente as transições documentadas", async () => {
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        await prisma.event.update({ where: { id: eventId }, data: { status: from } });
        const change = updateEventStatus(organizer.id, eventId, to);
        if (VALID.some(([a, b]) => a === from && b === to)) {
          await expect(change, `${from} -> ${to}`).resolves.toMatchObject({ status: to });
        } else {
          await expect(change, `${from} -> ${to}`).rejects.toMatchObject({ statusCode: 409 });
        }
      }
    }
  });

  it.each(["FINISHED", "CANCELLED"] as const)("não edita evento %s", async (status) => {
    await prisma.event.update({ where: { id: eventId }, data: { status } });
    await expect(
      updateEvent(organizer.id, eventId, {
        title: "Novo título",
        description: "B".repeat(300),
        category: "SHOW",
        bannerUrl: "",
        locationName: "Local",
        street: "Rua",
        number: "1",
        neighborhood: "Centro",
        city: "São Paulo, SP",
        eventDate: hoursFromNow(48).toISOString(),
        entryStartTime: hoursFromNow(47).toISOString(),
        isAdult: false,
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("cancela ingressos, pedidos e reservas com estorno simulado e preserva os utilizados", async () => {
    await prisma.sector.update({
      where: { id: sectorId },
      data: { totalCapacity: 10, availableCapacity: 10 },
    });
    const [used, active] = await buy(2);
    await checkIn(used.ticketCode);
    const pending = await reserveGeneralAdmission({ userId: customer.id, sectorId, quantity: 1 });

    await updateEventStatus(organizer.id, eventId, "CANCELLED");

    const tickets = await prisma.ticket.findMany({ where: { eventId } });
    expect(tickets.find((t) => t.id === used.id)?.status).toBe("USED");
    expect(tickets.find((t) => t.id === active.id)?.status).toBe("CANCELLED");
    const order = await prisma.order.findUniqueOrThrow({ where: { id: active.orderId } });
    expect(order.status).toBe("CANCELLED");
    expect(order.paymentDetails).toContain("Estorno simulado de R$ 80,00");
    const reservation = await prisma.reservation.findUniqueOrThrow({ where: { id: pending.id } });
    expect(reservation.status).toBe("CANCELLED");
    await expect(
      processCheckout({
        reservationId: pending.id,
        action: "APPROVE",
        customerId: customer.id,
        paymentMethod: "SIMULATED_PIX",
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("reabre as vendas só quando o encerramento foi por esgotamento", async () => {
    const [first] = await buy(2);
    expect(await getEvent()).toMatchObject({ status: "CLOSED", autoClosed: true });

    await cancelCustomerTicket(customer.id, first.id);
    expect(await getEvent()).toMatchObject({ status: "PUBLISHED", autoClosed: false });
  });

  it("mantém fechado o evento encerrado pelo organizador", async () => {
    const [ticket] = await buy(1);
    await updateEventStatus(organizer.id, eventId, "CLOSED");

    await cancelCustomerTicket(customer.id, ticket.id);
    expect(await getEvent()).toMatchObject({ status: "CLOSED", autoClosed: false });
  });

  it.each([
    ["CANCELLED", "cancelado"],
    ["DRAFT", "não foi publicado"],
  ] as const)("recusa na portaria ingresso de evento %s", async (status, message) => {
    const [ticket] = await buy(1);
    await prisma.event.update({ where: { id: eventId }, data: { status } });

    const result = await checkIn(ticket.ticketCode);
    expect(result.result).toBe("INVALID_CODE");
    expect(result.message).toContain(message);
    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe("ACTIVE");
  });

  it("libera a entrada uma única vez com leituras simultâneas", async () => {
    const [ticket] = await buy(1);
    const { succeeded } = await runConcurrently(10, () => checkIn(ticket.ticketCode));
    expect(succeeded.filter((r) => r.result === "VALID")).toHaveLength(1);
    expect(succeeded.filter((r) => r.result === "ALREADY_USED")).toHaveLength(9);
  });

  it("não informa 'já utilizado' quando o cancelamento vence a corrida com a portaria", async () => {
    const [ticket] = await buy(1);
    await runConcurrently(6, async (i): Promise<unknown> => {
      if (i === 0) return updateEventStatus(organizer.id, eventId, "CANCELLED");
      const result = await checkIn(ticket.ticketCode);
      const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
      if (stored.status === "CANCELLED") expect(result.result).toBe("INVALID_CODE");
      return result;
    }).then(({ failedStatuses }) => expect(failedStatuses).toEqual([]));
  });

  it("não estorna o ingresso cujo check-in acontece durante o cancelamento", async () => {
    const [entering, waiting] = await buy(2);

    let releaseGate = () => {};
    const gateHeld = new Promise<void>((resolve) => (releaseGate = resolve));
    let markCheckedIn = () => {};
    const checkedIn = new Promise<void>((resolve) => (markCheckedIn = resolve));
    const gate = prisma.$transaction(async (tx) => {
      await tx.ticket.update({
        where: { id: entering.id },
        data: { status: "USED", usedAt: new Date() },
      });
      markCheckedIn();
      await gateHeld;
    });

    await checkedIn;
    const cancellation = updateEventStatus(organizer.id, eventId, "CANCELLED");
    await new Promise((resolve) => setTimeout(resolve, 500));
    releaseGate();
    await Promise.all([gate, cancellation]);

    const tickets = await prisma.ticket.findMany({ where: { eventId } });
    expect(tickets.find((t) => t.id === entering.id)?.status).toBe("USED");
    expect(tickets.find((t) => t.id === waiting.id)?.status).toBe("CANCELLED");
    const order = await prisma.order.findUniqueOrThrow({ where: { id: entering.orderId } });
    expect(order.status).toBe("CANCELLED");
    expect(order.paymentDetails).toContain("R$ 80,00");
  });

  it("não registra estorno quando não há valor a devolver", async () => {
    const [ticket] = await buy(1);
    await checkIn(ticket.ticketCode);
    await updateEventStatus(organizer.id, eventId, "CANCELLED");

    const order = await prisma.order.findUniqueOrThrow({ where: { id: ticket.orderId } });
    expect(order.status).toBe("CANCELLED");
    expect(order.paymentDetails ?? "").not.toContain("Estorno");
  });

  it("deixa eventos cancelados fora da capacidade e da ocupação consolidadas", async () => {
    const [ticket] = await buy(1);
    await checkIn(ticket.ticketCode);
    const active = await createEvent(organizer.id);
    await createGeneralSector(active.id, 10);
    await updateEventStatus(organizer.id, eventId, "CANCELLED");

    const { summary, attendanceDistribution } = await getOrganizerAnalytics(organizer.id);
    expect(summary).toMatchObject({ totalCapacity: 10, occupancyRate: 0, totalRevenue: 80 });
    expect(attendanceDistribution.at(-1)).toMatchObject({ name: "Vagas Disponíveis", value: 10 });
  });

  it("não revela métricas a operador sem vínculo com o evento", async () => {
    const outsider = await createUser("GATEKEEPER");
    const error = await validateGateTicket({
      gatekeeperId: outsider.id,
      eventId,
      ticketCode: "QUALQUER",
    }).catch((reason: unknown) => reason);

    expect(error).toMatchObject({ statusCode: 403 });
    expect(JSON.stringify(error)).not.toContain("eventMetrics");
  });

  it("ignora ingressos cancelados na ocupação do organizador", async () => {
    const [first] = await buy(2);
    await cancelCustomerTicket(customer.id, first.id);

    const [event] = await listOrganizerEvents(organizer.id);
    expect(event).toMatchObject({ id: eventId, soldTickets: 1, activeTickets: 1 });
  });
});
