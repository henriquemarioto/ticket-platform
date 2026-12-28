import { Prisma, type Event } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/services/errors";

/**
 * Executa uma transação de estoque com a linha do evento bloqueada (ADR 0012).
 * As operações do mesmo evento formam fila, por isso os limites de espera são maiores que o padrão.
 */
export function withEventLock<T>(
  eventId: string,
  work: (tx: Prisma.TransactionClient, event: Event) => Promise<T>
): Promise<T> {
  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM "events" WHERE id = ${eventId} FOR UPDATE`;
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw new ServiceError("Evento não encontrado.", 404, "NOT_FOUND");
      return work(tx, event);
    },
    { maxWait: 10_000, timeout: 20_000 }
  );
}

/** O limite em totalCapacity evita que saldos antigos incorretos bloqueiem a devolução. */
export async function returnGeneralCapacity(
  tx: Prisma.TransactionClient,
  sectorId: string,
  quantity: number
) {
  await tx.$executeRaw`
    UPDATE "sectors"
    SET "availableCapacity" = LEAST("totalCapacity", "availableCapacity" + ${quantity})
    WHERE id = ${sectorId}
  `;
}

/** Em setores numerados, a capacidade disponível é sempre a contagem de assentos livres. */
export async function syncNumberedCapacity(tx: Prisma.TransactionClient, sectorIds: string[]) {
  if (sectorIds.length === 0) return;
  await tx.$executeRaw`
    UPDATE "sectors" AS sec
    SET "availableCapacity" = LEAST(
      sec."totalCapacity",
      (SELECT COUNT(*)::int FROM "seats" s WHERE s."sectorId" = sec.id AND s.status = 'AVAILABLE')
    )
    WHERE sec.id IN (${Prisma.join(sectorIds)})
  `;
}

/**
 * Devolve assentos e vagas de reservas que acabaram de sair de PENDING.
 * O assento só é liberado se o bloqueio ainda for o daquela reserva, pois outro cliente pode tê-lo reservado.
 */
export async function releaseReservedStock(tx: Prisma.TransactionClient, reservationIds: string[]) {
  if (reservationIds.length === 0) return;

  const releasedSeats = await tx.$queryRaw<Array<{ sectorId: string }>>`
    UPDATE "seats" AS s
    SET status = 'AVAILABLE', "reservedById" = NULL, "reservedUntil" = NULL
    FROM "reservation_items" ri
    JOIN "reservations" r ON r.id = ri."reservationId"
    WHERE ri."seatId" = s.id
      AND r.id IN (${Prisma.join(reservationIds)})
      AND s.status = 'RESERVED'
      AND s."reservedById" = r."userId"
      AND s."reservedUntil" = r."expiresAt"
    RETURNING s."sectorId"
  `;
  await syncNumberedCapacity(tx, [...new Set(releasedSeats.map((seat) => seat.sectorId))]);

  const generalItems = await tx.reservationItem.groupBy({
    by: ["sectorId"],
    where: {
      reservationId: { in: reservationIds },
      sector: { type: "GENERAL_ADMISSION" },
    },
    _sum: { quantity: true },
  });
  for (const { sectorId, _sum } of generalItems) {
    await returnGeneralCapacity(tx, sectorId, _sum.quantity ?? 0);
  }
}

/** Deve rodar com o evento bloqueado. */
export async function expireOverdueReservations(tx: Prisma.TransactionClient, eventId: string) {
  const overdue = await tx.reservation.findMany({
    where: { eventId, status: "PENDING", expiresAt: { lte: new Date() } },
    select: { id: true },
  });
  if (overdue.length === 0) return;

  const ids = overdue.map((reservation) => reservation.id);
  await tx.reservation.updateMany({
    where: { id: { in: ids }, status: "PENDING" },
    data: { status: "EXPIRED" },
  });
  await releaseReservedStock(tx, ids);
}
