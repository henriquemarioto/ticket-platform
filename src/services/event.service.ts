import { prisma } from "@/lib/prisma";
import { releaseExpiredReservations, releaseOverdueForListing } from "@/lib/lazy-expiration";
import { DEMO_GATEKEEPER_EMAIL, isDemoEvent } from "@/lib/demo/demo-lock";
import { generateSecureGatekeeperPassword } from "@/lib/crypto";
import { withEventLock, releaseReservedStock } from "@/lib/stock";
import {
  endOfBrasiliaDay,
  getBrasiliaDateKey,
  startOfBrasiliaDay,
} from "@/lib/utils/date-formatters";
import { Prisma, type EventStatus } from "@prisma/client";
import {
  getBannerUrlError,
  type CreateEventInput,
  type EventFilters,
  type UpdateEventInput,
} from "@/lib/validations/events";
import { ServiceError } from "./errors";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export interface SectorMetric {
  sectorName: string;
  capacity: number;
  sold: number;
  available: number;
  revenue: number;
  occupancyRate: number;
}

export interface SalesTimelineItem {
  date: string;
  formattedDate: string;
  amount: number;
  tickets: number;
}

export interface AttendanceItem {
  name: string;
  value: number;
}

const STATUS_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
  DRAFT: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["CLOSED", "CANCELLED"],
  CLOSED: ["PUBLISHED", "FINISHED", "CANCELLED"],
  FINISHED: [],
  CANCELLED: [],
};

const PUBLIC_STATUSES: EventStatus[] = ["PUBLISHED", "CLOSED", "FINISHED"];

export async function listPublicEvents(filters: Partial<EventFilters>) {
  await releaseOverdueForListing();

  const { q, category, categories, city, minPrice, maxPrice, startDate, endDate, sort } = filters;
  const selectedCategories = categories ?? (category ? [category] : undefined);
  const now = new Date();
  const rangeStart = startDate ? startOfBrasiliaDay(startDate) : now;

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      eventDate: {
        gte: rangeStart > now ? rangeStart : now,
        ...(endDate && { lte: endOfBrasiliaDay(endDate) }),
      },
      ...(q && {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
          { locationName: { contains: q, mode: "insensitive" } },
          { street: { contains: q, mode: "insensitive" } },
          { neighborhood: { contains: q, mode: "insensitive" } },
        ],
      }),
      ...(selectedCategories && { category: { in: selectedCategories } }),
      ...(city && { city: { contains: city, mode: "insensitive" } }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        sectors: {
          some: {
            price: {
              ...(minPrice !== undefined && { gte: minPrice }),
              ...(maxPrice !== undefined && { lte: maxPrice }),
            },
          },
        },
      }),
    },
    include: { sectors: true },
  });

  const formattedEvents = events.map((event) => {
    const minPriceVal =
      event.sectors.length > 0
        ? Math.min(...event.sectors.map((s) => s.price))
        : 0;

    return {
      id: event.id,
      title: event.title,
      description: event.description,
      category: event.category,
      bannerUrl: event.bannerUrl,
      locationName: event.locationName,
      street: event.street,
      number: event.number,
      neighborhood: event.neighborhood,
      city: event.city,
      eventDate: event.eventDate,
      endDate: event.endDate,
      entryStartTime: event.entryStartTime,
      isAdult: event.isAdult,
      minPrice: minPriceVal,
      status: event.status,
      sectors: event.sectors,
    };
  });

  formattedEvents.sort((a, b) => {
    if (sort === "price_asc") return a.minPrice - b.minPrice;
    if (sort === "price_desc") return b.minPrice - a.minPrice;
    if (sort === "title_asc") return a.title.localeCompare(b.title);
    return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
  });

  return formattedEvents;
}

/** Rascunhos e eventos cancelados não existem para o público. */
export async function getPublicEvent(id: string) {
  await releaseExpiredReservations(id);
  const event = await prisma.event.findFirst({
    where: { id, status: { in: PUBLIC_STATUSES } },
    include: { sectors: true, organizer: { select: { name: true } } },
  });
  if (!event) throw new ServiceError("Evento não encontrado.", 404);
  return event;
}

export async function listOrganizerEvents(organizerId: string) {
  const [events, ticketCounts] = await Promise.all([
    prisma.event.findMany({
      where: { organizerId },
      orderBy: { createdAt: "desc" },
      include: { sectors: true },
    }),
    prisma.ticket.groupBy({
      by: ["eventId", "status"],
      where: { event: { organizerId } },
      _count: true,
    }),
  ]);

  const countTickets = (eventId: string, status: "ACTIVE" | "USED") =>
    ticketCounts.find((count) => count.eventId === eventId && count.status === status)?._count ?? 0;

  return events.map((event) => {
    const activeTickets = countTickets(event.id, "ACTIVE");
    return {
      ...event,
      activeTickets,
      soldTickets: activeTickets + countTickets(event.id, "USED"),
    };
  });
}

export async function createEvent(organizerId: string, data: CreateEventInput) {
  return prisma.$transaction(async (tx) => {
    const newEvent = await tx.event.create({
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        eventDate: new Date(data.eventDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        entryStartTime: new Date(data.entryStartTime),
        locationName: data.locationName,
        street: data.street,
        number: data.number,
        neighborhood: data.neighborhood,
        city: data.city,
        bannerUrl: data.bannerUrl,
        isAdult: data.isAdult ?? false,
        externalId: data.externalId,
        organizerId,
        status: "PUBLISHED",
      },
    });

    for (const sectorData of data.sectors) {
      if (sectorData.type === "GENERAL_ADMISSION") {
        const capacity = sectorData.totalCapacity!;
        await tx.sector.create({
          data: {
            eventId: newEvent.id,
            name: sectorData.name,
            type: "GENERAL_ADMISSION",
            price: sectorData.price,
            totalCapacity: capacity,
            availableCapacity: capacity,
          },
        });
      } else if (sectorData.type === "NUMBERED_SEATS") {
        const rows = sectorData.rows!;
        const seatsPerRow = sectorData.seatsPerRow!;
        const capacity = rows.length * seatsPerRow;

        const newSector = await tx.sector.create({
          data: {
            eventId: newEvent.id,
            name: sectorData.name,
            type: "NUMBERED_SEATS",
            price: sectorData.price,
            totalCapacity: capacity,
            availableCapacity: capacity,
          },
        });

        const seatsData = [];
        for (const row of rows) {
          for (let i = 1; i <= seatsPerRow; i++) {
            seatsData.push({
              sectorId: newSector.id,
              row: row.trim().toUpperCase(),
              number: i,
              status: "AVAILABLE" as const,
            });
          }
        }

        await tx.seat.createMany({ data: seatsData });
      }
    }

    return newEvent;
  });
}

async function assertEventOwner(organizerId: string, eventId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new ServiceError("Evento não encontrado.", 404, "NOT_FOUND");
  if (event.organizerId !== organizerId) {
    throw new ServiceError("Você não tem permissão para gerenciar este evento.", 403, "FORBIDDEN");
  }
  return event;
}

/** A senha do organizador de teste é pública (UC31, RN14). */
function demoEventLockedError() {
  return new ServiceError(
    "Este evento faz parte da demonstração e não pode ser alterado. Crie o seu para testar.",
    403,
    "DEMO_EVENT_LOCKED"
  );
}

export async function updateEvent(organizerId: string, eventId: string, data: UpdateEventInput) {
  await assertEventOwner(organizerId, eventId);
  if (isDemoEvent(eventId)) throw demoEventLockedError();

  return withEventLock(eventId, async (tx, event) => {
    if (STATUS_TRANSITIONS[event.status].length === 0) {
      throw new ServiceError("Eventos finalizados ou cancelados não podem ser editados.", 409);
    }
    const bannerError = getBannerUrlError(data.bannerUrl, event.bannerUrl);
    if (bannerError) throw new ServiceError(bannerError, 400);

    return tx.event.update({
      where: { id: eventId },
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        bannerUrl: data.bannerUrl,
        locationName: data.locationName,
        street: data.street,
        number: data.number,
        neighborhood: data.neighborhood,
        city: data.city,
        eventDate: new Date(data.eventDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        entryStartTime: new Date(data.entryStartTime),
        isAdult: data.isAdult ?? false,
        externalId: data.externalId,
      },
    });
  });
}

export async function updateEventStatus(organizerId: string, eventId: string, status: EventStatus) {
  await assertEventOwner(organizerId, eventId);
  if (isDemoEvent(eventId)) throw demoEventLockedError();

  return withEventLock(eventId, async (tx, event) => {
    if (!STATUS_TRANSITIONS[event.status].includes(status)) {
      throw new ServiceError(
        "Esta mudança de status não é permitida para o evento.",
        409,
        "INVALID_STATUS_TRANSITION"
      );
    }
    if (status === "CANCELLED") await cancelEventSales(tx, eventId);

    return tx.event.update({
      where: { id: eventId },
      data: { status, autoClosed: false },
    });
  });
}

/** O estorno soma só os ingressos que este UPDATE cancelou, pois a portaria não usa o lock do evento (UC10 RN06). */
async function cancelEventSales(tx: Prisma.TransactionClient, eventId: string) {
  await tx.$executeRaw`
    WITH cancelled AS (
      UPDATE "tickets"
      SET status = 'CANCELLED', "updatedAt" = now() AT TIME ZONE 'UTC'
      WHERE "eventId" = ${eventId} AND status = 'ACTIVE'
      RETURNING "orderId", "sectorId"
    ),
    refunds AS (
      SELECT c."orderId", SUM(s.price)::numeric AS amount
      FROM cancelled c
      JOIN "sectors" s ON s.id = c."sectorId"
      GROUP BY c."orderId"
    )
    UPDATE "orders" AS o
    SET status = 'CANCELLED',
        "updatedAt" = now() AT TIME ZONE 'UTC',
        "paymentDetails" = CASE
          WHEN r.amount > 0 THEN concat_ws(
            ' | ',
            o."paymentDetails",
            'Estorno simulado de R$ ' || replace(to_char(r.amount, 'FM9999999990.00'), '.', ',')
              || ' por cancelamento do evento'
          )
          ELSE o."paymentDetails"
        END
    FROM (SELECT DISTINCT "orderId" FROM "tickets" WHERE "eventId" = ${eventId}) AS sales
    LEFT JOIN refunds r ON r."orderId" = sales."orderId"
    WHERE o.id = sales."orderId" AND o.status = 'APPROVED'
  `;

  const pending = await tx.reservation.findMany({
    where: { eventId, status: "PENDING" },
    select: { id: true },
  });
  const pendingIds = pending.map((reservation) => reservation.id);
  await tx.reservation.updateMany({
    where: { id: { in: pendingIds } },
    data: { status: "CANCELLED" },
  });
  await releaseReservedStock(tx, pendingIds);
}

export async function getPublicEventSeats(eventId: string, viewerId?: string) {
  await releaseExpiredReservations(eventId);

  const sectors = await prisma.sector.findMany({
    where: { eventId, event: { status: { in: PUBLIC_STATUSES } } },
    select: {
      id: true,
      name: true,
      type: true,
      price: true,
      totalCapacity: true,
      availableCapacity: true,
      seats: {
        orderBy: [{ row: "asc" }, { number: "asc" }],
        select: {
          id: true,
          row: true,
          number: true,
          status: true,
          reservedById: true,
          reservedUntil: true,
          reservationItems: {
            where: { reservation: { status: "PENDING" } },
            select: { reservationId: true },
          },
        },
      },
    },
  });

  if (sectors.length === 0) {
    throw new ServiceError("Evento não encontrado ou sem setores", 404);
  }

  return sectors.map((sector) => ({
    ...sector,
    seats: sector.seats.map(({ reservedById, reservationItems, ...seat }) => {
      const isMine = seat.status === "RESERVED" && Boolean(viewerId) && reservedById === viewerId;
      return {
        ...seat,
        isMine,
        ...(isMine && { reservationId: reservationItems[0]?.reservationId }),
      };
    }),
  }));
}

export async function listEventGatekeepers(organizerId: string, eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      gatekeepers: {
        include: {
          gatekeeper: {
            select: { id: true, name: true, email: true, createdAt: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!event) throw new ServiceError("Evento não encontrado.", 404);
  if (event.organizerId !== organizerId) {
    throw new ServiceError("Você não tem permissão para gerenciar a portaria deste evento.", 403);
  }

  return event.gatekeepers.map((eg) => ({
    id: eg.gatekeeper.id,
    name: eg.gatekeeper.name,
    email: eg.gatekeeper.email,
    assignedAt: eg.createdAt,
  }));
}

export async function assignEventGatekeeper(
  organizerId: string,
  eventId: string,
  data: { name: string; email?: string; password?: string; autoGenerate?: boolean }
) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new ServiceError("Evento não encontrado.", 404);
  if (event.organizerId !== organizerId) {
    throw new ServiceError("Você não tem permissão para adicionar portaria a este evento.", 403);
  }

  const { name, autoGenerate } = data;
  let email = data.email;
  let rawPassword = data.password?.trim();

  if (autoGenerate || !email) {
    const cleanTitle = event.title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 8);
    const randomSuffix = crypto.randomBytes(2).toString("hex");
    email = `portaria-${cleanTitle}-${randomSuffix}@ticketplatform.test`;
  }

  if (autoGenerate || !rawPassword) {
    rawPassword = generateSecureGatekeeperPassword();
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
    if (existingUser.role === "GATEKEEPER") {
      const existingLink = await prisma.eventGatekeeper.findUnique({
        where: {
          eventId_gatekeeperId: { eventId: event.id, gatekeeperId: existingUser.id },
        },
      });

      if (existingLink) {
        throw new ServiceError("Este operador de portaria já está vinculado ao evento.", 409);
      }

      await prisma.eventGatekeeper.create({
        data: { eventId: event.id, gatekeeperId: existingUser.id },
      });

      return {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        assignedAt: new Date().toISOString(),
      };
    } else {
      throw new ServiceError("O e-mail informado pertence a um usuário que não é operador de portaria.", 400);
    }
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);

  return prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: { name, email: email!, passwordHash, role: "GATEKEEPER" },
    });

    const eventLink = await tx.eventGatekeeper.create({
      data: { eventId: event.id, gatekeeperId: newUser.id },
    });

    return {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      assignedAt: eventLink.createdAt.toISOString(),
      generatedPassword: rawPassword,
    };
  });
}

export async function removeEventGatekeeper(organizerId: string, eventId: string, gatekeeperId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new ServiceError("Evento não encontrado.", 404);
  if (event.organizerId !== organizerId) {
    throw new ServiceError("Você não tem permissão para gerenciar a portaria deste evento.", 403);
  }

  const existingLink = await prisma.eventGatekeeper.findUnique({
    where: { eventId_gatekeeperId: { eventId, gatekeeperId } },
    include: { gatekeeper: { select: { email: true } } },
  });

  if (!existingLink) {
    throw new ServiceError("Operador de portaria não encontrado neste evento.", 404);
  }
  if (isDemoEvent(eventId) && existingLink.gatekeeper.email === DEMO_GATEKEEPER_EMAIL) {
    throw demoEventLockedError();
  }

  await prisma.eventGatekeeper.delete({
    where: { eventId_gatekeeperId: { eventId, gatekeeperId } },
  });

  return { message: "Operador de portaria desvinculado do evento com sucesso." };
}

export async function getOrganizerAnalytics(organizerId: string, eventId?: string | null) {
  const organizerEvents = await prisma.event.findMany({
    where: { organizerId },
    select: { id: true, title: true, status: true },
    orderBy: { createdAt: "desc" },
  });

  const isSingleEvent = Boolean(eventId && eventId !== "all");
  let targetEventIds: string[] = [];

  if (isSingleEvent && eventId) {
    const eventExists = organizerEvents.find((e) => e.id === eventId);
    if (!eventExists) {
      throw new ServiceError("Evento não encontrado ou não pertence a você.", 404);
    }
    targetEventIds = [eventId];
  } else {
    targetEventIds = organizerEvents.map((e) => e.id);
  }

  // Na visão consolidada, eventos cancelados mantêm o histórico de vendas, mas não contam como lotação (UC26 RN05).
  const occupancyEventIds = isSingleEvent
    ? targetEventIds
    : organizerEvents.filter((e) => e.status !== "CANCELLED").map((e) => e.id);

  const tickets =
    targetEventIds.length > 0
      ? await prisma.ticket.findMany({
          where: {
            eventId: { in: targetEventIds },
            status: { in: ["ACTIVE", "USED"] },
          },
          include: { sector: true },
        })
      : [];

  let totalCapacity = 0;
  let sectorsDistribution: SectorMetric[] = [];

  if (isSingleEvent && eventId) {
    const sectors = await prisma.sector.findMany({
      where: { eventId },
    });
    totalCapacity = sectors.reduce((acc, s) => acc + s.totalCapacity, 0);

    sectorsDistribution = sectors
      .map((sector) => {
        const sectorTickets = tickets.filter((t) => t.sectorId === sector.id);
        const sold = sectorTickets.length;
        const available = Math.max(0, sector.totalCapacity - sold);
        const revenue = sectorTickets.reduce((acc, t) => acc + (t.sector?.price || 0), 0);
        const sectorOccupancy =
          sector.totalCapacity > 0
            ? Number(((sold / sector.totalCapacity) * 100).toFixed(2))
            : 0;

        return {
          sectorName: sector.name,
          capacity: sector.totalCapacity,
          sold,
          available,
          revenue: Number(revenue.toFixed(2)),
          occupancyRate: sectorOccupancy,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  } else if (occupancyEventIds.length > 0) {
    const capacityAggregate = await prisma.sector.aggregate({
      where: { eventId: { in: occupancyEventIds } },
      _sum: { totalCapacity: true },
    });
    totalCapacity = capacityAggregate._sum.totalCapacity || 0;
  }

  const totalTicketsSold = tickets.length;
  const occupiedPlaces = tickets.filter((t) => occupancyEventIds.includes(t.eventId)).length;
  const totalRevenue = tickets.reduce((acc, t) => acc + (t.sector?.price || 0), 0);
  const checkedInCount = tickets.filter((t) => t.status === "USED").length;

  const occupancyRate =
    totalCapacity > 0 ? Number(((occupiedPlaces / totalCapacity) * 100).toFixed(2)) : 0;
  const checkInRate =
    totalTicketsSold > 0 ? Number(((checkedInCount / totalTicketsSold) * 100).toFixed(2)) : 0;
  const averageTicketPrice =
    totalTicketsSold > 0 ? Number((totalRevenue / totalTicketsSold).toFixed(2)) : 0;

  const today = new Date();
  const salesTimeline: SalesTimelineItem[] = [6, 5, 4, 3, 2, 1, 0].map((daysAgo) => {
    const date = getBrasiliaDateKey(today.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const [, month, day] = date.split("-");
    const dayTickets = tickets.filter((ticket) => getBrasiliaDateKey(ticket.createdAt) === date);
    const amount = dayTickets.reduce((total, ticket) => total + ticket.sector.price, 0);

    return {
      date,
      formattedDate: `${day}/${month}`,
      amount: Number(amount.toFixed(2)),
      tickets: dayTickets.length,
    };
  });

  const attendanceDistribution: AttendanceItem[] = [
    {
      name: "Presentes (Check-in)",
      value: checkedInCount,
    },
    {
      name: "Aguardando Entrada",
      value: Math.max(0, totalTicketsSold - checkedInCount),
    },
    {
      name: "Vagas Disponíveis",
      value: Math.max(0, totalCapacity - occupiedPlaces),
    },
  ];

  return {
    events: organizerEvents.map((e) => ({ id: e.id, title: e.title })),
    summary: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalTicketsSold,
      totalCapacity,
      occupancyRate,
      checkedInCount,
      checkInRate,
      averageTicketPrice,
    },
    sectors: sectorsDistribution,
    salesTimeline,
    attendanceDistribution,
  };
}
