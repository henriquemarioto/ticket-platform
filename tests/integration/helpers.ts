import { randomUUID } from "crypto";
import type { Event, EventStatus, Role, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { mockCookies } from "../setup";

const HOUR = 60 * 60 * 1000;

const userIds: string[] = [];

export const hoursFromNow = (hours: number) => new Date(Date.now() + hours * HOUR);

export async function createUser(role: Role): Promise<User> {
  const user = await prisma.user.create({
    data: {
      name: `${role} de teste`,
      email: `${role.toLowerCase()}-${randomUUID()}@example.com`,
      passwordHash: "hash",
      role,
    },
  });
  userIds.push(user.id);
  return user;
}

export async function cleanupUsers() {
  await prisma.user.deleteMany({ where: { id: { in: userIds.splice(0) } } });
}

export async function loginAs(user: User | null) {
  mockCookies.clear();
  if (user) await createSession({ id: user.id, email: user.email, role: user.role });
}

export async function createEvent(
  organizerId: string,
  overrides: { id?: string; status?: EventStatus; eventDate?: Date; entryStartTime?: Date } = {}
): Promise<Event> {
  const eventDate = overrides.eventDate ?? hoursFromNow(48);
  return prisma.event.create({
    data: {
      id: overrides.id,
      title: "Evento de teste",
      description: "A".repeat(300),
      bannerUrl: "",
      locationName: "Casa de Shows",
      city: "São Paulo, SP",
      organizerId,
      eventDate,
      entryStartTime: overrides.entryStartTime ?? new Date(eventDate.getTime() - HOUR),
      status: overrides.status ?? "PUBLISHED",
    },
  });
}

export async function createGeneralSector(eventId: string, capacity: number, price = 100) {
  return prisma.sector.create({
    data: {
      eventId,
      name: "Pista",
      type: "GENERAL_ADMISSION",
      price,
      totalCapacity: capacity,
      availableCapacity: capacity,
    },
  });
}

export async function createNumberedSector(eventId: string, seatCount: number, price = 100) {
  return prisma.sector.create({
    data: {
      eventId,
      name: "Cadeiras",
      type: "NUMBERED_SEATS",
      price,
      totalCapacity: seatCount,
      availableCapacity: seatCount,
      seats: {
        create: Array.from({ length: seatCount }, (_, i) => ({ row: "A", number: i + 1 })),
      },
    },
    include: { seats: { orderBy: { number: "asc" } } },
  });
}

/** Vence a reserva e o bloqueio dos assentos dela, como se os 10 minutos tivessem passado. */
export async function expireReservation(reservationId: string) {
  const expiresAt = hoursFromNow(-1);
  const { userId } = await prisma.reservation.update({
    where: { id: reservationId },
    data: { expiresAt },
  });
  await prisma.seat.updateMany({
    where: {
      status: "RESERVED",
      reservedById: userId,
      reservationItems: { some: { reservationId } },
    },
    data: { reservedUntil: expiresAt },
  });
}

export async function availableCapacity(sectorId: string) {
  const sector = await prisma.sector.findUniqueOrThrow({ where: { id: sectorId } });
  return sector.availableCapacity;
}

export function jsonRequest(url: string, method: string, body?: unknown, headers?: HeadersInit) {
  return new Request(`http://localhost:3000${url}`, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Executa todas as chamadas ao mesmo tempo e devolve o statusCode de cada falha. */
export async function runConcurrently<T>(count: number, action: (index: number) => Promise<T>) {
  const results = await Promise.allSettled(Array.from({ length: count }, (_, i) => action(i)));
  return {
    succeeded: results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])),
    failedStatuses: results.flatMap((r) =>
      r.status === "rejected" ? [(r.reason as { statusCode?: number }).statusCode] : []
    ),
  };
}
