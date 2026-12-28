type DateInput = Date | string | number;

const TIME_ZONE = "America/Sao_Paulo";

/** O Brasil não adota horário de verão desde 2019, então o deslocamento é fixo. */
const BRASILIA_OFFSET = "-03:00";

const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const WEEKDAYS_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

interface BrasiliaParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
}

function getBrasiliaParts(value: DateInput): BrasiliaParts | null {
  const date = new Date(value);
  if (isNaN(date.getTime())) return null;

  const parts = partsFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

const timeOf = (p: BrasiliaParts) => `${p.hour}:${p.minute}`;
const dateKeyOf = (p: BrasiliaParts) => `${p.year}-${p.month}-${p.day}`;
const numericDateOf = (p: BrasiliaParts) => `${p.day}/${p.month}/${p.year}`;

/**
 * - Mesmo dia: "qua, 30 dez · 19h até 21h30"
 * - Dias distintos: "sex, 01 jan · 18h até sáb, 02 jan · 2h"
 * - Sem data final: "qua, 30 dez · 19h"
 *
 * O ano aparece só quando o evento não começa no ano corrente: "sex, 01 jan 2027 · 18h".
 */
export function formatShortDateRange(
  startDate: DateInput,
  endDate?: DateInput | null,
  now: DateInput = new Date()
): string {
  const start = getEventDateParts(startDate);
  if (!start.day) return "";

  const showYear = start.year !== getEventDateParts(now).year;
  const momentOf = ({ weekday, day, month, year, time }: typeof start) =>
    `${weekday}, ${day} ${month}${showYear ? ` ${year}` : ""} · ${time}`;

  const end = endDate ? getEventDateParts(endDate) : null;
  if (!end?.day) return momentOf(start);

  const isSameDay = getBrasiliaDateKey(startDate) === getBrasiliaDateKey(endDate!);
  return `${momentOf(start)} até ${isSameDay ? end.time : momentOf(end)}`;
}

/**
 * - Mesmo dia do evento: "Abertura dos portões às 19:30"
 * - Data diferente: "Abertura dos portões em 20/11 às 19:30"
 */
export function formatEntryTime(entryStartTime: DateInput, eventDate?: DateInput): string {
  const entry = entryStartTime ? getBrasiliaParts(entryStartTime) : null;
  if (!entry) return "";

  const event = eventDate ? getBrasiliaParts(eventDate) : null;
  if (event && dateKeyOf(entry) === dateKeyOf(event)) {
    return `Abertura dos portões às ${timeOf(entry)}`;
  }

  return `Abertura dos portões em ${entry.day}/${entry.month} às ${timeOf(entry)}`;
}

/** Ex.: "20/11/2026 às 19:30" */
export function formatDateTime(date: DateInput): string {
  const parts = getBrasiliaParts(date);
  return parts ? `${numericDateOf(parts)} às ${timeOf(parts)}` : "";
}

/** Ex.: "19:30" */
export function formatTime(date: DateInput): string {
  const parts = getBrasiliaParts(date);
  return parts ? timeOf(parts) : "";
}

/** Dia do calendário em Brasília, no formato YYYY-MM-DD. */
export function getBrasiliaDateKey(date: DateInput): string {
  const parts = getBrasiliaParts(date);
  return parts ? dateKeyOf(parts) : "";
}

/** Ex.: { day: "26", month: "dez", weekday: "sáb", time: "19h30", year: "2026" } */
export function getEventDateParts(date: DateInput): {
  day: string;
  month: string;
  weekday: string;
  time: string;
  year: string;
} {
  const parts = getBrasiliaParts(date);
  if (!parts) return { day: "", month: "", weekday: "", time: "", year: "" };

  return {
    day: parts.day,
    month: MONTHS_SHORT[Number(parts.month) - 1],
    weekday: WEEKDAYS_SHORT[new Date(`${dateKeyOf(parts)}T00:00:00Z`).getUTCDay()],
    time: parts.minute === "00" ? `${Number(parts.hour)}h` : `${Number(parts.hour)}h${parts.minute}`,
    year: parts.year,
  };
}

/** Valor de um input datetime-local (YYYY-MM-DDTHH:mm) no relógio de Brasília. */
export function formatToDatetimeLocal(date: DateInput = new Date()): string {
  const parts = getBrasiliaParts(date);
  return parts ? `${dateKeyOf(parts)}T${timeOf(parts)}` : "";
}

/** Interpreta o valor de um input datetime-local como relógio de Brasília. Vazio ou inválido retorna "". */
export function parseDatetimeLocalToISO(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return "";
  const date = new Date(`${value}:00${BRASILIA_OFFSET}`);
  return isNaN(date.getTime()) ? "" : date.toISOString();
}

export function startOfBrasiliaDay(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000${BRASILIA_OFFSET}`);
}

export function endOfBrasiliaDay(dateKey: string): Date {
  return new Date(`${dateKey}T23:59:59.999${BRASILIA_OFFSET}`);
}
