import { randomUUID } from 'crypto';
import { EventStatus, Prisma, Role, SectorType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DEMO_GATEKEEPER_EMAIL } from './demo-lock';
import { buildDemoEvents } from './events-catalog';

export const DEMO_PASSWORD = 'Senha123!';

const ORGANIZER_EMAIL = 'organizador@ticketplatform.test';

export const DEMO_USERS = [
  { email: ORGANIZER_EMAIL, name: 'Organizador Oficial', role: Role.ORGANIZER },
  { email: 'cliente1@ticketplatform.test', name: 'Lucas Silva (Cliente Primário)', role: Role.CUSTOMER },
  { email: 'cliente2@ticketplatform.test', name: 'Camila Santos (Cliente Secundária)', role: Role.CUSTOMER },
  { email: DEMO_GATEKEEPER_EMAIL, name: 'Roberto Validador Portaria', role: Role.GATEKEEPER },
];

/** Apaga tudo e recria os dados de demonstração (UC31). Exige uma transação para ser tudo ou nada. */
export async function resetDemoData(tx: Prisma.TransactionClient) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const userIds = new Map<string, string>();

  for (const { email, name, role } of DEMO_USERS) {
    const user = await tx.user.upsert({
      where: { email },
      update: { name, role, passwordHash },
      create: { email, name, role, passwordHash },
      select: { id: true },
    });
    userIds.set(email, user.id);
  }

  await tx.$executeRaw`
    TRUNCATE TABLE "ticket_validation_logs", "event_gatekeepers", "tickets", "orders", "reservation_items",
      "reservations", "seats", "sectors", "events", "rate_limits"
  `;

  const { count: removedUsers } = await tx.user.deleteMany({
    where: { email: { notIn: DEMO_USERS.map(({ email }) => email) } },
  });

  const demoEvents = buildDemoEvents(new Date());
  const organizerId = userIds.get(ORGANIZER_EMAIL)!;
  const gatekeeperId = userIds.get(DEMO_GATEKEEPER_EMAIL)!;

  const events: Prisma.EventCreateManyInput[] = [];
  const sectors: Prisma.SectorCreateManyInput[] = [];
  const seats: Prisma.SeatCreateManyInput[] = [];

  for (const { sectors: demoSectors, ...event } of demoEvents) {
    events.push({ ...event, status: EventStatus.PUBLISHED, organizerId });

    for (const { name, type, price, capacity, rows = [], seatsPerRow = 0 } of demoSectors) {
      const sectorId = randomUUID();
      sectors.push({
        id: sectorId,
        eventId: event.id,
        name,
        type,
        price,
        totalCapacity: capacity,
        availableCapacity: capacity,
      });

      if (type !== SectorType.NUMBERED_SEATS) continue;
      for (const row of rows) {
        for (let number = 1; number <= seatsPerRow; number++) {
          seats.push({ id: randomUUID(), sectorId, row, number });
        }
      }
    }
  }

  await tx.event.createMany({ data: events });
  await tx.eventGatekeeper.createMany({ data: events.map(({ id }) => ({ eventId: id!, gatekeeperId })) });
  await tx.sector.createMany({ data: sectors });
  await tx.seat.createMany({ data: seats });

  return { events: events.length, removedUsers };
}
