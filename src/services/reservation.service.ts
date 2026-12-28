import type { Event, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { expireOverdueReservations, syncNumberedCapacity, withEventLock } from "@/lib/stock";
import { ServiceError } from "./errors";

const RESERVATION_TTL_MS = 10 * 60 * 1000;

function assertEventOnSale(event: Event) {
  if (event.status !== "PUBLISHED") {
    throw new ServiceError("As vendas deste evento não estão abertas.", 409, "EVENT_NOT_ON_SALE");
  }
  if (event.eventDate <= new Date()) {
    throw new ServiceError("Este evento já começou.", 409, "EVENT_ALREADY_STARTED");
  }
}

function withEventOnSale<T>(eventId: string, work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return withEventLock(eventId, async (tx, event) => {
    assertEventOnSale(event);
    await expireOverdueReservations(tx, eventId);
    return work(tx);
  });
}

export async function reserveGeneralAdmission(input: {
  userId: string;
  sectorId: string;
  quantity: number;
}) {
  const { userId, sectorId, quantity } = input;

  const sector = await prisma.sector.findUnique({ where: { id: sectorId } });
  if (!sector) throw new ServiceError("Setor não encontrado", 404);
  if (sector.type !== "GENERAL_ADMISSION") {
    throw new ServiceError("Este setor exige a escolha de assentos.", 400);
  }

  const reservation = await withEventOnSale(sector.eventId, async (tx) => {
    const updated = await tx.sector.updateMany({
      where: { id: sectorId, availableCapacity: { gte: quantity } },
      data: { availableCapacity: { decrement: quantity } },
    });
    if (updated.count === 0) {
      throw new ServiceError("Vagas insuficientes no setor para a quantidade solicitada.", 409);
    }

    return tx.reservation.create({
      data: {
        userId,
        eventId: sector.eventId,
        expiresAt: new Date(Date.now() + RESERVATION_TTL_MS),
        items: { create: { sectorId, quantity, unitPrice: sector.price } },
      },
    });
  });

  return {
    id: reservation.id,
    sectorId,
    quantity,
    unitPrice: sector.price,
    totalPrice: sector.price * quantity,
    expiresAt: reservation.expiresAt,
  };
}

export async function reserveNumberedSeats(input: {
  userId: string;
  eventId: string;
  sectorId: string;
  seatIds: string[];
}) {
  const { userId, eventId, sectorId, seatIds } = input;

  const sector = await prisma.sector.findUnique({
    where: { id: sectorId },
    include: { seats: { where: { id: { in: seatIds } }, select: { id: true } } },
  });
  if (!sector) throw new ServiceError("Setor não encontrado", 404);
  if (sector.type !== "NUMBERED_SEATS") {
    throw new ServiceError("Setor não é de assentos numerados", 400);
  }
  if (sector.eventId !== eventId || sector.seats.length !== seatIds.length) {
    throw new ServiceError("Os assentos informados não pertencem a este setor do evento.", 400);
  }

  const reservation = await withEventOnSale(eventId, async (tx) => {
    const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

    const updated = await tx.seat.updateMany({
      where: { id: { in: seatIds }, sectorId, status: "AVAILABLE" },
      data: { status: "RESERVED", reservedById: userId, reservedUntil: expiresAt },
    });
    if (updated.count !== seatIds.length) {
      throw new ServiceError(
        "Um ou mais assentos selecionados já foram reservados por outro cliente.",
        409
      );
    }
    await syncNumberedCapacity(tx, [sectorId]);

    return tx.reservation.create({
      data: {
        userId,
        eventId,
        expiresAt,
        items: {
          create: seatIds.map((seatId) => ({ sectorId, seatId, unitPrice: sector.price })),
        },
      },
      include: { items: { include: { seat: true } } },
    });
  });

  return {
    reservationId: reservation.id,
    reservedSeats: reservation.items.map((item) => `${item.seat?.row}${item.seat?.number}`),
    totalPrice: sector.price * seatIds.length,
    reservedUntil: reservation.expiresAt,
  };
}
