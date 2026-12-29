import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Sector } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { EventCard } from "@/components/modules/events/event-card";
import { SectorItem } from "@/components/modules/events/SectorItem";
import { TicketStrip } from "@/components/modules/home/ticket-strip";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const sector = (overrides: Partial<Sector>): Sector => ({
  id: "s1",
  eventId: "e1",
  name: "Pista",
  type: "GENERAL_ADMISSION",
  price: 50,
  totalCapacity: 10,
  availableCapacity: 10,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe("Disponibilidade nas telas", () => {
  const renderSector = (overrides: Partial<Sector>, isOnSale = true) =>
    renderToStaticMarkup(
      createElement(SectorItem, { sector: sector(overrides), eventId: "e1", isOnSale })
    );

  it("mantém o mapa acessível no setor numerado sem lugares livres", () => {
    const html = renderSector({ type: "NUMBERED_SEATS", availableCapacity: 0 });
    expect(html).toContain("Esgotado");
    expect(html).toContain("Ver lugares");
  });

  it("não oferece compra em pista esgotada nem em evento fora de venda", () => {
    expect(renderSector({ availableCapacity: 0 })).not.toContain("<button");
    expect(renderSector({ type: "NUMBERED_SEATS", availableCapacity: 0 }, false)).not.toContain("<button");
  });

  it("mostra primeiro os setores disponíveis na faixa da home", () => {
    const html = renderToStaticMarkup(
      createElement(TicketStrip, {
        eventId: "e1",
        eventTitle: "Show",
        sectors: [10, 20, 30, 90].map((price) =>
          sector({
            id: `s${price}`,
            name: `Setor ${price}`,
            price,
            availableCapacity: price === 90 ? 5 : 0,
          })
        ),
      })
    );
    expect(html).toContain("Setor 90");
    expect(html.indexOf("Setor 90")).toBeLessThan(html.indexOf("Setor 10"));
  });

  it("anuncia ingressos em breve para evento sem setor", () => {
    const strip = renderToStaticMarkup(
      createElement(TicketStrip, { eventId: "e1", eventTitle: "Show", sectors: [] })
    );
    const card = renderToStaticMarkup(
      createElement(EventCard, {
        id: "e1",
        title: "Show",
        eventDate: new Date(),
        locationName: "Casa",
        city: "Recife, PE",
        bannerUrl: null,
        minPrice: null,
        category: "SHOW",
      })
    );
    for (const html of [strip, card]) {
      expect(html).toContain("Ingressos em breve");
      expect(html).not.toMatch(/0,00|Esgotado/);
    }
  });

  it("oferece entrar e criar conta no rodapé só a visitantes", () => {
    expect(renderToStaticMarkup(createElement(Footer, {}))).toContain("Criar conta");
    expect(renderToStaticMarkup(createElement(Footer, { role: "CUSTOMER" }))).not.toMatch(
      /Criar conta|Entrar/
    );
  });

  it.each([undefined, "GATEKEEPER"])("credita o autor no rodapé (papel: %s)", (role) => {
    const html = renderToStaticMarkup(createElement(Footer, { role }));
    expect(html).toContain("Paulo Marioto");
    expect(html).toContain('href="https://paulomarioto.vercel.app"');
  });
});
