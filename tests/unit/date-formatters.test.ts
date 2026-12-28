import { describe, it, expect } from "vitest";
import {
  endOfBrasiliaDay,
  formatDateTime,
  formatEntryTime,
  formatShortDateRange,
  formatToDatetimeLocal,
  getBrasiliaDateKey,
  getEventDateParts,
  parseDatetimeLocalToISO,
  startOfBrasiliaDay,
} from "@/lib/utils/date-formatters";

// 26/12/2026 (sábado) às 22:30 em Brasília já é dia 27 em UTC.
const LATE_NIGHT = "2026-12-27T01:30:00.000Z";

describe("Datas no horário de Brasília", () => {
  it("separa as partes da data para os blocos de evento", () => {
    expect(getEventDateParts("2026-12-26T22:30:00.000Z")).toEqual({
      day: "26",
      month: "dez",
      weekday: "sáb",
      time: "19h30",
      year: "2026",
    });
    expect(getEventDateParts(LATE_NIGHT).day).toBe("26");
    expect(getEventDateParts("2026-12-26T23:00:00.000Z").time).toBe("20h");
    expect(getEventDateParts("inválida").day).toBe("");
  });

  it("mantém o dia de Brasília perto da meia-noite", () => {
    expect(formatShortDateRange(LATE_NIGHT, "2026-12-27T02:30:00Z", LATE_NIGHT)).toBe(
      "sáb, 26 dez · 22h30 até 23h30"
    );
    expect(formatEntryTime("2026-12-26T23:00:00Z", LATE_NIGHT)).toBe("Abertura dos portões às 20:00");
    expect(formatDateTime(LATE_NIGHT)).toBe("26/12/2026 às 22:30");
    expect(getBrasiliaDateKey(LATE_NIGHT)).toBe("2026-12-26");
  });

  it("formata o período do evento e mostra o ano só fora do ano corrente", () => {
    const now = "2026-12-28T12:00:00Z";
    const start = "2027-01-01T21:00:00Z";
    const end = "2027-01-02T05:00:00Z";

    expect(formatShortDateRange("2026-12-30T22:00:00Z", "2026-12-31T00:30:00Z", now)).toBe(
      "qua, 30 dez · 19h até 21h30"
    );
    expect(formatShortDateRange("2026-12-30T22:00:00Z", null, now)).toBe("qua, 30 dez · 19h");
    expect(formatShortDateRange(start, end, start)).toBe("sex, 01 jan · 18h até sáb, 02 jan · 2h");
    expect(formatShortDateRange(start, end, now)).toBe("sex, 01 jan 2027 · 18h até sáb, 02 jan 2027 · 2h");
    // 01:00 UTC de 1º de janeiro ainda é 2026 em Brasília.
    expect(formatShortDateRange(start, null, "2027-01-01T01:00:00Z")).toBe("sex, 01 jan 2027 · 18h");
    expect(formatShortDateRange("inválida")).toBe("");
  });

  it("converte datetime-local de ida e volta sem usar o fuso do navegador", () => {
    expect(formatToDatetimeLocal(LATE_NIGHT)).toBe("2026-12-26T22:30");
    expect(parseDatetimeLocalToISO("2026-12-26T22:30")).toBe(LATE_NIGHT);
    expect(parseDatetimeLocalToISO("")).toBe("");
  });

  it("delimita o dia inteiro em Brasília", () => {
    expect(startOfBrasiliaDay("2026-12-26").toISOString()).toBe("2026-12-26T03:00:00.000Z");
    expect(endOfBrasiliaDay("2026-12-26").toISOString()).toBe("2026-12-27T02:59:59.999Z");
  });
});
