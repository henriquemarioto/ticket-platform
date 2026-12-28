import { getEventDateParts } from "@/lib/utils/date-formatters";

interface Availability {
  availableCapacity: number;
}

/** Um evento sem setores ainda não abriu as vendas, então não está esgotado. */
export function getAvailability(sectors: Availability[]) {
  if (sectors.length === 0) return "soon";
  return sectors.some((sector) => sector.availableCapacity > 0) ? "available" : "sold-out";
}

export function formatEventMoment(date: Date) {
  const { weekday, day, month, time } = getEventDateParts(date);
  return `${weekday}, ${day} ${month} · ${time}`;
}

/** "Bahia Sonora: Festival de Ritmos" vira nome em destaque e complemento. */
export function splitTitle(title: string) {
  const [name, ...rest] = title.split(": ");
  return { name, complement: rest.join(": ") };
}
