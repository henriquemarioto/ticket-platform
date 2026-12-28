import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { expireOverdueReservations, withEventLock } from "@/lib/stock";

/** Consulta sem lock primeiro: leituras do mapa só entram na fila do evento quando há o que liberar. */
export async function releaseExpiredReservations(eventId: string) {
  const overdue = await prisma.reservation.findFirst({
    where: { eventId, status: "PENDING", expiresAt: { lte: new Date() } },
    select: { id: true },
  });
  if (!overdue) return;

  await withEventLock(eventId, (tx) => expireOverdueReservations(tx, eventId));
}

/** Libera as vencidas dos eventos à venda. Uma falha aqui não pode tirar a vitrine do ar. */
export async function releaseOverdueForListing() {
  const now = new Date();
  const logFailure = (error: unknown) =>
    logger.error("[LazyExpiration] Falha ao liberar reservas vencidas da vitrine", error);

  try {
    const overdue = await prisma.reservation.findMany({
      where: {
        status: "PENDING",
        expiresAt: { lte: now },
        event: { status: "PUBLISHED", eventDate: { gte: now } },
      },
      distinct: ["eventId"],
      select: { eventId: true },
    });
    await Promise.all(
      overdue.map(({ eventId }) => releaseExpiredReservations(eventId).catch(logFailure))
    );
  } catch (error) {
    logFailure(error);
  }
}
