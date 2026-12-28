import { beforeEach, describe, expect, it } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";
import { createSession } from "@/lib/auth";
import { createEventSchema, createSectorSchema } from "@/lib/validations/events";
import { getSafeReturnUrl } from "@/lib/utils/return-url";
import { findLostSelection, type SeatView } from "@/lib/utils/seat-selection";
import { mockCookies } from "../setup";

describe("Seleção no mapa de assentos (UC28)", () => {
  const seat = (id: string, overrides: Partial<SeatView> = {}): SeatView => ({
    id,
    row: "A",
    number: 1,
    status: "AVAILABLE",
    reservedUntil: null,
    isMine: false,
    ...overrides,
  });

  it("não trata a própria reserva como assento perdido", () => {
    const seats = [seat("a", { status: "RESERVED", isMine: true })];
    expect(findLostSelection(["a"], seats)).toEqual({ unavailableIds: ["a"], takenByOthers: false });
  });

  it("avisa quando outro comprador ocupa um assento selecionado", () => {
    const seats = [seat("a"), seat("b", { status: "RESERVED" }), seat("c", { status: "SOLD" })];
    expect(findLostSelection(["a", "b"], seats)).toEqual({ unavailableIds: ["b"], takenByOthers: true });
    expect(findLostSelection(["a"], seats)).toEqual({ unavailableIds: [], takenByOthers: false });
  });
});

describe("Retorno seguro após o login (UC03 RN04)", () => {
  it.each([
    "https://mal.example",
    "//mal.example",
    "/\\mal.example",
    "/\t/mal.example",
    "/..//mal.example",
    "javascript:alert(1)",
    "mal.example",
    "",
    null,
    42,
  ])("recusa %j", (value) => {
    expect(getSafeReturnUrl(value)).toBeNull();
  });

  it("aceita caminhos internos", () => {
    expect(getSafeReturnUrl("/events/1?a=b#c")).toBe("/events/1?a=b#c");
  });
});

describe("Proxy não transporta identidade (ADR 0011)", () => {
  beforeEach(() => mockCookies.clear());

  it("descarta x-user-* recebidos e não os devolve ao navegador", async () => {
    const token = await createSession({ id: "org-1", email: "org@test.com", role: "ORGANIZER" });
    const response = await proxy(
      new NextRequest("http://localhost:3000/organizer", {
        headers: { cookie: `session=${token}`, "x-user-id": "forjado", "x-user-role": "ORGANIZER" },
      })
    );

    for (const name of ["x-user-id", "x-user-role", "x-user-email"]) {
      expect(response.headers.get(name)).toBeNull();
      expect(response.headers.get(`x-middleware-request-${name}`)).toBeNull();
    }
    expect(response.headers.get("x-middleware-override-headers")).not.toContain("x-user-");
  });
});

describe("Alcance do proxy", () => {
  const matches = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

  it.each(["/icon.svg", "/apple-icon.png", "/favicon.ico"])("ignora o ícone %s", (url) => {
    expect(matches(url)).toBe(false);
  });

  it.each(["/", "/my-tickets", "/organizer", "/api/gate/events"])("intercepta %s", (url) => {
    expect(matches(url)).toBe(true);
  });
});

describe("Limites do setor (UC10 RN09)", () => {
  const isValid = (sector: object) =>
    createSectorSchema.safeParse({ name: "Setor", price: 10, ...sector }).success;
  const general = (totalCapacity: number) => isValid({ type: "GENERAL_ADMISSION", totalCapacity });
  const numbered = (rows: string[], seatsPerRow: number) =>
    isValid({ type: "NUMBERED_SEATS", rows, seatsPerRow });
  const rows = (count: number) => Array.from({ length: count }, (_, i) => `F${i}`);

  it("limita a pista a 100.000 vagas", () => {
    expect(general(100_000)).toBe(true);
    expect(general(100_001)).toBe(false);
    expect(general(3_000_000_000)).toBe(false);
  });

  it("limita o setor numerado a 50 fileiras de 50 lugares, com nome", () => {
    expect(numbered(rows(50), 50)).toBe(true);
    expect(numbered(rows(51), 10)).toBe(false);
    expect(numbered(["A"], 51)).toBe(false);
    expect(numbered(["A", " "], 10)).toBe(false);
  });
});

describe("Capa do evento", () => {
  const bannerError = (bannerUrl: string) =>
    createEventSchema.safeParse({ bannerUrl }).error?.issues.some((issue) => issue.path[0] === "bannerUrl");

  it.each([
    "https://images.unsplash.com/photo-1",
    "https://image.tmdb.org/t/p/w780/a.jpg",
    "https://s1.ticketm.net/dam/a.jpg",
    "",
  ])("aceita %j", (url) => expect(bannerError(url)).toBe(false));

  it.each([
    "http://images.unsplash.com/photo-1",
    "https://images.unsplash.com.mal.example/a.jpg",
    "javascript:alert(1)",
    "nada",
  ])("recusa %j", (url) => expect(bannerError(url)).toBe(true));
});
