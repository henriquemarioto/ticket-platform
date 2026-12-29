import { describe, expect, it } from "vitest";
import { getPosterSize, groupByMonth } from "@/components/modules/events/event-groups";

const COLUMNS = 3;
const SPANS = { feature: [2, 2], wide: [2, 1], full: [3, 1], regular: [1, 1] };

/** Reproduz o posicionamento automático do CSS Grid, sem `dense`: o cursor nunca volta. */
function placePosters(count: number) {
  const grid: boolean[][] = [];
  const isTaken = (row: number, column: number) => grid[row]?.[column] ?? false;
  let row = 0;
  let column = 0;

  for (let index = 0; index < count; index++) {
    const [width, height] = SPANS[getPosterSize(index, count)];
    const cells = () =>
      Array.from({ length: width * height }, (_, cell) => [
        row + Math.floor(cell / width),
        column + (cell % width),
      ]);
    while (column + width > COLUMNS || cells().some(([r, c]) => isTaken(r, c))) {
      column++;
      if (column >= COLUMNS) {
        column = 0;
        row++;
      }
    }
    for (const [r, c] of cells()) {
      grid[r] ??= Array(COLUMNS).fill(false);
      grid[r][c] = true;
    }
  }
  return grid;
}

describe("groupByMonth", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const event = (id: string, eventDate: string) => ({ id, eventDate });

  it("usa o mês de Brasília na virada em UTC e mostra o ano só quando não é o corrente", () => {
    const groups = groupByMonth(
      [
        event("a", "2026-12-26T22:00:00Z"),
        event("b", "2027-01-01T02:59:00Z"),
        event("c", "2027-01-01T03:00:00Z"),
      ],
      now
    );
    expect(groups.map(({ key, label, events }) => [key, label, events.map(({ id }) => id)])).toEqual([
      ["2026-12", "Dezembro", ["a", "b"]],
      ["2027-01", "Janeiro 2027", ["c"]],
    ]);
  });

  it("considera o ano corrente em Brasília", () => {
    const [group] = groupByMonth([event("a", "2026-12-31T23:00:00Z")], new Date("2027-01-01T01:00:00Z"));
    expect(group.label).toBe("Dezembro");
  });
});

describe("getPosterSize", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])("preenche a grade sem buracos com %i evento(s)", (count) => {
    expect(placePosters(count).flat()).not.toContain(false);
  });
});
