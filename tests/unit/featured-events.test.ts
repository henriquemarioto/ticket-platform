import type { EventCategory } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { pickFeatured } from "@/components/modules/home/featured";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const HOUR_MS = 60 * 60 * 1000;

const event = (id: string, category: EventCategory, hoursAhead: number, availableCapacity = 10) => ({
  id,
  category,
  eventDate: new Date(NOW + hoursAhead * HOUR_MS),
  sectors: [{ availableCapacity }],
});

const pickIds = (events: ReturnType<typeof event>[]) => pickFeatured(events, NOW).map(({ id }) => id);

describe("Seleção dos destaques da home (UC11 RN06)", () => {
  it("prioriza shows e festivais a 24h ou mais, depois os próximos, depois outras categorias", () => {
    const agenda = [
      event("filme", "MOVIE", 1),
      event("show-hoje", "SHOW", 23),
      event("festival-24h", "FESTIVAL", 24),
      event("teatro", "THEATER", 30),
      event("show-depois", "SHOW", 48),
    ];
    expect(pickIds(agenda)).toEqual(["festival-24h", "show-depois", "show-hoje", "filme", "teatro"]);
  });

  it("limita a 5 eventos, sem repetir e em ordem cronológica", () => {
    const agenda = Array.from({ length: 8 }, (_, i) => event(`show-${i}`, "SHOW", 48 + i));
    expect(pickIds(agenda)).toEqual(["show-0", "show-1", "show-2", "show-3", "show-4"]);
  });

  it("ignora esgotados e eventos sem setor quando há algum disponível", () => {
    const agenda = [
      event("esgotado", "SHOW", 48, 0),
      { ...event("sem-setor", "SHOW", 49), sectors: [] },
      event("filme", "MOVIE", 50),
    ];
    expect(pickIds(agenda)).toEqual(["filme"]);
  });

  it("mostra só o próximo evento quando nenhum está disponível", () => {
    expect(pickIds([event("a", "MOVIE", 1, 0), event("b", "SHOW", 48, 0)])).toEqual(["a"]);
  });

  it("não destaca nada com a agenda vazia", () => {
    expect(pickIds([])).toEqual([]);
  });
});
