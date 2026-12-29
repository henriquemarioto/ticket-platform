import { describe, expect, it } from "vitest";
import { sortGateEvents } from "@/lib/gate-events";

const event = (id: string, day: string, state: "open" | "upcoming" | "ended") => ({
  id,
  eventDate: `2026-12-${day}T20:00:00.000Z`,
  isSelectable: state === "open",
  isEnded: state === "ended",
});

describe("sortGateEvents", () => {
  it("mostra abertos, depois futuros por data e por último os encerrados mais recentes", () => {
    const events = [
      event("encerrado-antigo", "01", "ended"),
      event("encerrado-recente", "20", "ended"),
      event("futuro-distante", "31", "upcoming"),
      event("futuro-proximo", "30", "upcoming"),
      event("aberto-2", "29", "open"),
      event("aberto-1", "28", "open"),
    ];
    expect(sortGateEvents(events).map(({ id }) => id)).toEqual([
      "aberto-1",
      "aberto-2",
      "futuro-proximo",
      "futuro-distante",
      "encerrado-recente",
      "encerrado-antigo",
    ]);
  });
});
