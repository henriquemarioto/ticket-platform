import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { releaseExpiredReservations } from "@/lib/lazy-expiration";
import { processCheckout } from "@/services/checkout.service";
import { reserveGeneralAdmission, reserveNumberedSeats } from "@/services/reservation.service";
import { cancelCustomerTicket } from "@/services/ticket.service";
import { updateEventStatus } from "@/services/event.service";
import {
  availableCapacity,
  cleanupUsers,
  createEvent,
  createGeneralSector,
  createNumberedSector,
  createUser,
  expireReservation,
  runConcurrently,
} from "./helpers";

const REQUESTS = 10;

describe("Estoque processado uma única vez sob concorrência (ADR 0012)", () => {
  let organizer: User;
  let customer: User;
  let otherCustomer: User;
  let eventId: string;

  beforeEach(async () => {
    organizer = await createUser("ORGANIZER");
    customer = await createUser("CUSTOMER");
    otherCustomer = await createUser("CUSTOMER");
    eventId = (await createEvent(organizer.id)).id;
  });

  afterAll(cleanupUsers);

  const checkout = (reservationId: string, action: "APPROVE" | "REJECT", customerId = customer.id) =>
    processCheckout({ reservationId, action, customerId, paymentMethod: "SIMULATED_PIX" });

  it("aprova a mesma reserva uma única vez", async () => {
    const sector = await createGeneralSector(eventId, 20);
    const { id } = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: sector.id,
      quantity: 2,
    });

    const { succeeded, failedStatuses } = await runConcurrently(REQUESTS, () => checkout(id, "APPROVE"));

    expect(succeeded).toHaveLength(1);
    expect(failedStatuses).toEqual(Array(REQUESTS - 1).fill(409));
    expect(await prisma.order.count({ where: { reservationId: id } })).toBe(1);
    expect(await prisma.ticket.count({ where: { eventId } })).toBe(2);
    expect(await availableCapacity(sector.id)).toBe(18);
  });

  it("recusa a mesma reserva uma única vez e devolve o estoque exato", async () => {
    const sector = await createGeneralSector(eventId, 20);
    const { id } = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: sector.id,
      quantity: 3,
    });
    await reserveGeneralAdmission({ userId: otherCustomer.id, sectorId: sector.id, quantity: 6 });

    const { succeeded, failedStatuses } = await runConcurrently(REQUESTS, () => checkout(id, "REJECT"));

    expect(succeeded).toHaveLength(1);
    expect(failedStatuses).toEqual(Array(REQUESTS - 1).fill(409));
    expect(await availableCapacity(sector.id)).toBe(14);
  });

  it("nunca emite ingresso e devolve vaga na mesma reserva", async () => {
    const sector = await createNumberedSector(eventId, 4);
    const seatIds = sector.seats.slice(0, 2).map((s) => s.id);
    const { reservationId } = await reserveNumberedSeats({
      userId: customer.id,
      eventId,
      sectorId: sector.id,
      seatIds,
    });

    const { succeeded } = await runConcurrently(REQUESTS, (i) =>
      checkout(reservationId, i % 2 === 0 ? "APPROVE" : "REJECT")
    );

    expect(succeeded).toHaveLength(1);
    const approved = succeeded[0].status === "APPROVED";
    expect(await prisma.ticket.count({ where: { eventId } })).toBe(approved ? 2 : 0);
    expect(await prisma.seat.count({ where: { id: { in: seatIds }, status: "SOLD" } })).toBe(
      approved ? 2 : 0
    );
    expect(await availableCapacity(sector.id)).toBe(approved ? 2 : 4);
  });

  it("libera cada reserva vencida uma única vez", async () => {
    const general = await createGeneralSector(eventId, 100);
    const numbered = await createNumberedSector(eventId, 5);
    const ga = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: general.id,
      quantity: 5,
    });
    await reserveGeneralAdmission({ userId: otherCustomer.id, sectorId: general.id, quantity: 6 });
    const seats = await reserveNumberedSeats({
      userId: customer.id,
      eventId,
      sectorId: numbered.id,
      seatIds: numbered.seats.slice(0, 3).map((s) => s.id),
    });
    expect(await availableCapacity(numbered.id)).toBe(2);
    await expireReservation(ga.id);
    await expireReservation(seats.reservationId);

    await runConcurrently(REQUESTS, () => releaseExpiredReservations(eventId));

    expect(await availableCapacity(general.id)).toBe(94);
    expect(await availableCapacity(numbered.id)).toBe(5);
    expect(await prisma.seat.count({ where: { sectorId: numbered.id, status: "AVAILABLE" } })).toBe(5);
    expect(await prisma.reservation.count({ where: { eventId, status: "EXPIRED" } })).toBe(2);
  });

  it("não paga reserva vencida, mesmo competindo com a expiração", async () => {
    const sector = await createGeneralSector(eventId, 10);
    const { id } = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: sector.id,
      quantity: 4,
    });
    await expireReservation(id);

    const { failedStatuses } = await runConcurrently<unknown>(REQUESTS, (i) =>
      i % 2 === 0 ? checkout(id, "APPROVE") : releaseExpiredReservations(eventId)
    );

    expect(failedStatuses).toEqual(Array(REQUESTS / 2).fill(410));
    expect(await prisma.ticket.count({ where: { eventId } })).toBe(0);
    expect(await availableCapacity(sector.id)).toBe(10);
  });

  it("não libera assento que já foi reservado de novo por outro cliente", async () => {
    const sector = await createNumberedSector(eventId, 2);
    const seatId = sector.seats[0].id;
    const first = await reserveNumberedSeats({
      userId: customer.id,
      eventId,
      sectorId: sector.id,
      seatIds: [seatId],
    });
    await expireReservation(first.reservationId);
    await reserveNumberedSeats({ userId: otherCustomer.id, eventId, sectorId: sector.id, seatIds: [seatId] });

    await prisma.reservation.update({
      where: { id: first.reservationId },
      data: { status: "PENDING" },
    });
    await releaseExpiredReservations(eventId);

    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seatId } });
    expect(seat).toMatchObject({ status: "RESERVED", reservedById: otherCustomer.id });
    expect(await availableCapacity(sector.id)).toBe(1);
  });

  it("cancela o mesmo ingresso uma única vez", async () => {
    const sector = await createGeneralSector(eventId, 10);
    const { id } = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: sector.id,
      quantity: 2,
    });
    await checkout(id, "APPROVE");
    const ticket = await prisma.ticket.findFirstOrThrow({ where: { eventId } });

    const { succeeded } = await runConcurrently(REQUESTS, () =>
      cancelCustomerTicket(customer.id, ticket.id)
    );

    expect(succeeded).toHaveLength(1);
    expect(await availableCapacity(sector.id)).toBe(9);
  });

  it("não deixa ingresso ativo quando o evento é cancelado durante os pagamentos", async () => {
    const sector = await createGeneralSector(eventId, 100);
    const reservations = await Promise.all(
      Array.from({ length: 6 }, () =>
        reserveGeneralAdmission({ userId: customer.id, sectorId: sector.id, quantity: 1 })
      )
    );

    await runConcurrently(7, async (i) => {
      if (i === 3) return updateEventStatus(organizer.id, eventId, "CANCELLED");
      return checkout(reservations[i > 3 ? i - 1 : i].id, "APPROVE");
    });

    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.status).toBe("CANCELLED");
    expect(await prisma.ticket.count({ where: { eventId, status: "ACTIVE" } })).toBe(0);
    expect(await prisma.reservation.count({ where: { eventId, status: "PENDING" } })).toBe(0);
  });
});
