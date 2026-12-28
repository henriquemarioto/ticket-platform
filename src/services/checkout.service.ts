import crypto from "crypto";
import { Prisma, type Reservation, type ReservationItem } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateSecureTicketCode, generateTicketQRPayload } from "@/lib/crypto";
import { releaseReservedStock, withEventLock } from "@/lib/stock";
import { ServiceError } from "./errors";

const DEFAULT_REJECTION_REASON = "Pagamento recusado pela operadora do cartão.";

export interface ProcessCheckoutInput {
  reservationId: string;
  action: "APPROVE" | "REJECT";
  paymentMethod: string;
  reason?: string;
  customerId: string;
}

type ReservationWithItems = Reservation & { items: ReservationItem[] };

async function findOwnReservation(reservationId: string, customerId: string) {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { items: true },
  });
  if (!reservation) throw new ServiceError("Reserva não encontrada", 404);
  if (reservation.userId !== customerId) throw new ServiceError("Acesso negado", 403);
  return reservation;
}

/** Só quem tira a reserva de PENDING executa os efeitos do pagamento ou da recusa. */
async function claimReservation(
  tx: Prisma.TransactionClient,
  reservationId: string,
  status: "COMPLETED" | "CANCELLED"
) {
  const claimed = await tx.reservation.updateMany({
    where: { id: reservationId, status: "PENDING", expiresAt: { gt: new Date() } },
    data: { status },
  });
  if (claimed.count === 1) return;

  const current = await tx.reservation.findUniqueOrThrow({ where: { id: reservationId } });
  if (current.status === "PENDING" || current.status === "EXPIRED") {
    throw new ServiceError("A reserva expirou", 410);
  }
  throw new ServiceError("Reserva já foi processada ou cancelada", 409);
}

async function sellReservedSeats(tx: Prisma.TransactionClient, reservation: ReservationWithItems) {
  const seatIds = reservation.items.flatMap((item) => item.seatId ?? []);
  if (seatIds.length === 0) return;

  const sold = await tx.seat.updateMany({
    where: {
      id: { in: seatIds },
      status: "RESERVED",
      reservedById: reservation.userId,
      reservedUntil: reservation.expiresAt,
    },
    data: { status: "SOLD", reservedById: null, reservedUntil: null },
  });
  if (sold.count !== seatIds.length) {
    throw new ServiceError("Um ou mais assentos não estão mais reservados para você.", 409);
  }
}

async function issueTicket(
  tx: Prisma.TransactionClient,
  orderId: string,
  reservation: ReservationWithItems,
  item: ReservationItem
) {
  const ticketCode = generateSecureTicketCode();
  const issuedAt = Math.floor(Date.now() / 1000);
  const { secureToken, qrPayload } = generateTicketQRPayload(ticketCode, reservation.eventId, issuedAt);

  const ticket = await tx.ticket.create({
    data: {
      orderId,
      eventId: reservation.eventId,
      sectorId: item.sectorId,
      seatId: item.seatId,
      customerId: reservation.userId,
      ticketCode,
      qrPayload,
      secureToken,
      shareToken: crypto.randomUUID(),
    },
    include: { sector: true, seat: true },
  });

  return {
    id: ticket.id,
    ticketCode: ticket.ticketCode,
    seatNumber: ticket.seat ? `${ticket.seat.row}${ticket.seat.number}` : undefined,
    sectorName: ticket.sector.name,
    status: ticket.status,
  };
}

async function closeEventIfSoldOut(tx: Prisma.TransactionClient, eventId: string): Promise<void> {
  const eventSectors = await tx.sector.findMany({
    where: { eventId },
    select: { id: true, type: true, totalCapacity: true },
  });

  if (eventSectors.length === 0) return;

  for (const sector of eventSectors) {
    if (sector.type === "GENERAL_ADMISSION") {
      const activeCount = await tx.ticket.count({
        where: { sectorId: sector.id, status: { in: ["ACTIVE", "USED"] } },
      });
      if (activeCount < sector.totalCapacity) return;
    } else {
      const nonSold = await tx.seat.count({
        where: { sectorId: sector.id, status: { not: "SOLD" } },
      });
      if (nonSold > 0) return;
    }
  }

  await tx.event.updateMany({
    where: { id: eventId, status: "PUBLISHED" },
    data: { status: "CLOSED", autoClosed: true },
  });
}

async function approveReservation(
  tx: Prisma.TransactionClient,
  reservation: ReservationWithItems,
  totalAmount: number,
  paymentMethod: string
) {
  await claimReservation(tx, reservation.id, "COMPLETED");
  await sellReservedSeats(tx, reservation);

  const order = await tx.order.create({
    data: {
      customerId: reservation.userId,
      reservationId: reservation.id,
      totalAmount,
      status: "APPROVED",
      paymentMethod,
    },
  });

  const tickets = [];
  for (const item of reservation.items) {
    for (let i = 0; i < item.quantity; i++) {
      tickets.push(await issueTicket(tx, order.id, reservation, item));
    }
  }

  await closeEventIfSoldOut(tx, reservation.eventId);

  return {
    success: true,
    status: "APPROVED" as const,
    orderId: order.id,
    totalPaid: totalAmount,
    tickets,
  };
}

async function rejectReservation(
  tx: Prisma.TransactionClient,
  reservation: ReservationWithItems,
  totalAmount: number,
  paymentMethod: string,
  reason: string
) {
  await claimReservation(tx, reservation.id, "CANCELLED");
  await releaseReservedStock(tx, [reservation.id]);

  const order = await tx.order.create({
    data: {
      customerId: reservation.userId,
      reservationId: reservation.id,
      totalAmount,
      status: "REJECTED",
      paymentMethod,
      paymentDetails: reason,
    },
  });

  return { success: false, status: "REJECTED" as const, orderId: order.id, error: reason };
}

export async function processCheckout(input: ProcessCheckoutInput) {
  const { reservationId, action, paymentMethod, customerId } = input;
  const reservation = await findOwnReservation(reservationId, customerId);
  const totalAmount = reservation.items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0
  );

  return withEventLock(reservation.eventId, async (tx, event) => {
    if (event.status === "CANCELLED") {
      throw new ServiceError("Este evento foi cancelado.", 409, "EVENT_CANCELLED");
    }
    return action === "APPROVE"
      ? approveReservation(tx, reservation, totalAmount, paymentMethod)
      : rejectReservation(
          tx,
          reservation,
          totalAmount,
          paymentMethod,
          input.reason || DEFAULT_REJECTION_REASON
        );
  });
}

export async function getApprovedOrder(orderId: string, customerId: string) {
  return prisma.order.findFirst({
    where: { id: orderId, customerId, status: "APPROVED" },
    select: { id: true, totalAmount: true, _count: { select: { tickets: true } } },
  });
}
