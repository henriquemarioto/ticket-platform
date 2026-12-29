import { getBrasiliaDateKey } from "@/lib/utils/date-formatters";

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export type PosterSize = "feature" | "wide" | "full" | "regular";

export function groupByMonth<T extends { eventDate: Date | string }>(events: T[], now = new Date()) {
  const currentYear = getBrasiliaDateKey(now).slice(0, 4);
  const groups = new Map<string, { key: string; label: string; events: T[] }>();

  for (const event of events) {
    const key = getBrasiliaDateKey(event.eventDate).slice(0, 7);
    const group = groups.get(key);
    if (group) {
      group.events.push(event);
      continue;
    }
    const [year, month] = key.split("-");
    const name = MONTHS[Number(month) - 1];
    groups.set(key, { key, label: year === currentYear ? name : `${name} ${year}`, events: [event] });
  }

  return [...groups.values()];
}

/** Tamanhos que preenchem uma grade de 3 colunas sem deixar buracos, com qualquer quantidade de eventos. */
export function getPosterSize(index: number, count: number): PosterSize {
  if (count === 1) return "full";
  const isFirst = index === 0;
  if (count % 3 === 0) return isFirst ? "feature" : "regular";
  const isLast = index === count - 1;
  return isFirst || (count % 3 === 1 && isLast) ? "wide" : "regular";
}
