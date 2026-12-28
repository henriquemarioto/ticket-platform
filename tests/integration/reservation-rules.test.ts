import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { processCheckout } from "@/services/checkout.service";
import { reserveGeneralAdmission, reserveNumberedSeats } from "@/services/reservation.service";
import { reserveSeatsSchema } from "@/lib/validations/reservation";
import {
  availableCapacity,
  cleanupUsers,
  createEvent,
  createGeneralSector,
  createNumberedSector,
  createUser,
  expireReservation,
  hoursFromNow,
} from "./helpers";

describe("Regras de reserva (UC13, UC14, UC16)", () => {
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

  const expectNothingReserved = async () => {
    expect(await prisma.reservation.count({ where: { userId: customer.id } })).toBe(0);
    expect(await prisma.seat.count({ where: { reservedById: customer.id } })).toBe(0);
  };

  it("não aceita assento VIP pelo preço de outro setor", async () => {
    const cheap = await createNumberedSector(eventId, 2, 54);
    const vip = await createNumberedSector(eventId, 2, 72);

    await expect(
      reserveNumberedSeats({
        userId: customer.id,
        eventId,
        sectorId: cheap.id,
        seatIds: [vip.seats[0].id],
      })
    ).rejects.toMatchObject({ statusCode: 400 });
    await expectNothingReserved();
  });

  it("não aceita assento nem setor de outro evento", async () => {
    const otherEvent = await createEvent(organizer.id);
    const sector = await createNumberedSector(eventId, 2);
    const foreign = await createNumberedSector(otherEvent.id, 2);

    await expect(
      reserveNumberedSeats({
        userId: customer.id,
        eventId,
        sectorId: sector.id,
        seatIds: [foreign.seats[0].id],
      })
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      reserveNumberedSeats({
        userId: customer.id,
        eventId,
        sectorId: foreign.id,
        seatIds: [foreign.seats[0].id],
      })
    ).rejects.toMatchObject({ statusCode: 400 });
    await expectNothingReserved();
  });

  it.each(["DRAFT", "CLOSED", "FINISHED", "CANCELLED"] as const)(
    "recusa reserva em evento %s",
    async (status) => {
      const general = await createGeneralSector(eventId, 5);
      const numbered = await createNumberedSector(eventId, 2);
      await prisma.event.update({ where: { id: eventId }, data: { status } });

      await expect(
        reserveGeneralAdmission({ userId: customer.id, sectorId: general.id, quantity: 1 })
      ).rejects.toMatchObject({ statusCode: 409 });
      await expect(
        reserveNumberedSeats({
          userId: customer.id,
          eventId,
          sectorId: numbered.id,
          seatIds: [numbered.seats[0].id],
        })
      ).rejects.toMatchObject({ statusCode: 409 });
      await expectNothingReserved();
    }
  );

  it("recusa reserva em evento que já começou", async () => {
    const started = await createEvent(organizer.id, { eventDate: hoursFromNow(-1) });
    const sector = await createGeneralSector(started.id, 5);

    await expect(
      reserveGeneralAdmission({ userId: customer.id, sectorId: sector.id, quantity: 1 })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("recusa assentos repetidos e tipo de setor trocado", async () => {
    const general = await createGeneralSector(eventId, 5);
    const numbered = await createNumberedSector(eventId, 2);
    const seatId = numbered.seats[0].id;

    expect(
      reserveSeatsSchema.safeParse({ eventId, sectorId: numbered.id, seatIds: [seatId, seatId] }).success
    ).toBe(false);
    await expect(
      reserveGeneralAdmission({ userId: customer.id, sectorId: numbered.id, quantity: 1 })
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      reserveNumberedSeats({ userId: customer.id, eventId, sectorId: general.id, seatIds: [seatId] })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("controla availableCapacity no setor numerado", async () => {
    const sector = await createNumberedSector(eventId, 5);
    const { reservationId } = await reserveNumberedSeats({
      userId: customer.id,
      eventId,
      sectorId: sector.id,
      seatIds: sector.seats.slice(0, 2).map((s) => s.id),
    });
    expect(await availableCapacity(sector.id)).toBe(3);

    await processCheckout({
      reservationId,
      action: "REJECT",
      customerId: customer.id,
      paymentMethod: "SIMULATED_PIX",
    });
    expect(await availableCapacity(sector.id)).toBe(5);
  });

  it("libera reservas vencidas do evento antes de reservar", async () => {
    const general = await createGeneralSector(eventId, 2);
    const numbered = await createNumberedSector(eventId, 1);
    const seatIds = [numbered.seats[0].id];
    const ga = await reserveGeneralAdmission({
      userId: customer.id,
      sectorId: general.id,
      quantity: 2,
    });
    const seats = await reserveNumberedSeats({
      userId: customer.id,
      eventId,
      sectorId: numbered.id,
      seatIds,
    });
    await expireReservation(ga.id);
    await expireReservation(seats.reservationId);

    await reserveGeneralAdmission({ userId: otherCustomer.id, sectorId: general.id, quantity: 2 });
    await reserveNumberedSeats({ userId: otherCustomer.id, eventId, sectorId: numbered.id, seatIds });

    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seatIds[0] } });
    expect(seat.reservedById).toBe(otherCustomer.id);
    expect(await availableCapacity(general.id)).toBe(0);
    expect(await availableCapacity(numbered.id)).toBe(0);
  });
});
