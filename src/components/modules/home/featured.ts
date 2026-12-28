import type { EventCategory } from "@prisma/client";
import { getAvailability } from "./format";

const FEATURED_LIMIT = 5;
const FEATURED_NOTICE_MS = 24 * 60 * 60 * 1000;

interface FeaturedCandidate {
  category: EventCategory;
  eventDate: Date;
  sectors: { availableCapacity: number }[];
}

/** Recebe a agenda em ordem cronológica, que se mantém dentro de cada grupo de prioridade (UC11 RN06). */
export function pickFeatured<T extends FeaturedCandidate>(events: T[], now = Date.now()): T[] {
  const priority = ({ category, eventDate }: T) => {
    if (category !== "SHOW" && category !== "FESTIVAL") return 2;
    return eventDate.getTime() >= now + FEATURED_NOTICE_MS ? 0 : 1;
  };
  const available = events.filter((event) => getAvailability(event.sectors) === "available");

  if (available.length === 0) return events.slice(0, 1);
  return available.sort((a, b) => priority(a) - priority(b)).slice(0, FEATURED_LIMIT);
}
