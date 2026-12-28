import { prisma } from "@/lib/prisma";
import { generateSharePasscode } from "@/lib/crypto";
import { returnGeneralCapacity, syncNumberedCapacity, withEventLock } from "@/lib/stock";
import { ServiceError } from "./errors";

export async function cancelCustomerTicket(userId: string, ticketId: string) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { sector: true, seat: true },
  });

  if (!ticket) throw new ServiceError("Ingresso não encontrado", 404);
  if (ticket.customerId !== userId) {
    throw new ServiceError("Você não tem permissão para cancelar este ingresso", 403);
  }

  if (ticket.status !== "ACTIVE") {
    const msg =
      ticket.status === "USED"
        ? "Não é possível cancelar um ingresso que já foi utilizado."
        : "Este ingresso já se encontra cancelado.";
    throw new ServiceError(msg, 400);
  }

  await withEventLock(ticket.eventId, async (tx, event) => {
    if (event.eventDate <= new Date()) {
      throw new ServiceError(
        "Não é possível cancelar ingressos de eventos que já ocorreram ou estão em andamento.",
        400
      );
    }

    const cancelled = await tx.ticket.updateMany({
      where: { id: ticket.id, status: "ACTIVE" },
      data: { status: "CANCELLED" },
    });
    if (cancelled.count === 0) {
      throw new ServiceError("O ingresso já foi alterado ou cancelado concorrentemente.", 409);
    }

    if (ticket.seatId) {
      await tx.seat.update({
        where: { id: ticket.seatId },
        data: { status: "AVAILABLE", reservedById: null, reservedUntil: null },
      });
      await syncNumberedCapacity(tx, [ticket.sectorId]);
    } else {
      await returnGeneralCapacity(tx, ticket.sectorId, 1);
    }

    if (event.status === "CLOSED" && event.autoClosed) {
      await tx.event.update({
        where: { id: event.id },
        data: { status: "PUBLISHED", autoClosed: false },
      });
    }
  });

  return {
    ticketId: ticket.id,
    status: "CANCELLED",
    seatRestored: ticket.seat ? `${ticket.seat.row.toUpperCase()}${ticket.seat.number}` : null,
    refundAmount: ticket.sector.price,
    cancelledAt: new Date().toISOString(),
  };
}

export async function createTicketShareLink(userId: string, ticketId: string) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, customerId: true, shareToken: true, status: true },
  });

  if (!ticket) throw new ServiceError("Ingresso não encontrado", 404);
  if (ticket.customerId !== userId) throw new ServiceError("Acesso negado", 403);

  const passcode = generateSharePasscode(ticket.shareToken);
  const shareUrl = `/tickets/share/${ticket.shareToken}?key=${passcode}`;

  return { shareToken: ticket.shareToken, shareUrl };
}

export async function listCustomerTickets(userId: string) {
  const tickets = await prisma.ticket.findMany({
    where: { customerId: userId },
    select: {
      id: true,
      ticketCode: true,
      qrPayload: true,
      status: true,
      usedAt: true,
      event: {
        select: {
          id: true,
          title: true,
          bannerUrl: true,
          locationName: true,
          city: true,
          eventDate: true,
          endDate: true,
          entryStartTime: true,
        },
      },
      sector: { select: { id: true, name: true, type: true, price: true } },
      seat: { select: { id: true, row: true, number: true } },
    },
    orderBy: { event: { eventDate: "asc" } },
  });

  const now = new Date();
  const upcomingTickets = tickets.filter(
    (t) => t.status === "ACTIVE" && new Date(t.event.eventDate) > now
  );
  const pastTickets = tickets.filter(
    (t) => t.status !== "ACTIVE" || new Date(t.event.eventDate) <= now
  );

  return { upcomingTickets, pastTickets };
}
