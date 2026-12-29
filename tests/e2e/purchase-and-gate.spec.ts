import { randomUUID } from "crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient, type Role } from "@prisma/client";
import axe from "axe-core";
import bcrypt from "bcryptjs";
import { databaseUrl } from "./database";

const HOUR = 60 * 60 * 1000;
const PASSWORD = "Senha123!";
const WCAG_21_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const runId = randomUUID().slice(0, 8);
const eventTitle = `Jornada ${runId}`;
const emailOf = (role: Role) => `${role.toLowerCase()}-${runId}@example.com`;

declare global {
  interface Window {
    axe: typeof axe;
  }
}

const prisma = new PrismaClient({ datasourceUrl: databaseUrl });

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const createUser = (role: Role, name: string) =>
    prisma.user.create({ data: { name, email: emailOf(role), passwordHash, role } });

  await createUser("CUSTOMER", "Cliente E2E");
  const organizer = await createUser("ORGANIZER", "Organizador E2E");
  const gatekeeper = await createUser("GATEKEEPER", "Portaria E2E");

  await prisma.event.create({
    data: {
      title: eventTitle,
      description: "Evento criado pelo teste ponta a ponta. ".repeat(10),
      bannerUrl: "",
      locationName: "Casa de Shows",
      city: "São Paulo, SP",
      entryStartTime: new Date(Date.now() - HOUR),
      eventDate: new Date(Date.now() + HOUR),
      endDate: new Date(Date.now() + 5 * HOUR),
      organizerId: organizer.id,
      gatekeepers: { create: { gatekeeperId: gatekeeper.id } },
      sectors: {
        create: {
          name: "Cadeiras",
          type: "NUMBERED_SEATS",
          price: 100,
          totalCapacity: 4,
          availableCapacity: 4,
          seats: { create: [1, 2, 3, 4].map((number) => ({ row: "A", number })) },
        },
      },
    },
  });
});

// Evento, reserva, pedido, ingresso e validações saem em cascata com os usuários.
test.afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: `-${runId}@example.com` } } });
  await prisma.$disconnect();
});

async function login(page: Page, role: Role) {
  await page.getByLabel("E-mail").fill(emailOf(role));
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

async function expectAccessible(page: Page, screen: string) {
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async (tags) => {
    // O mapa do Google é um iframe de terceiros, fora do nosso controle.
    const results = await window.axe.run(document, { runOnly: tags, iframes: false });
    return results.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ html, failureSummary }) => `${html}\n${failureSummary}`),
    }));
  }, WCAG_21_AA);
  expect.soft(violations, `Acessibilidade: ${screen}`).toEqual([]);
}

test("cliente compra o assento A1 e a portaria valida o ingresso uma única vez", async ({ page, browser }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Entrar" })).toBeVisible();
  await expectAccessible(page, "login");
  await login(page, "CUSTOMER");

  await page.goto("/events");
  await page.getByRole("link", { name: eventTitle }).click();
  await expect(page.getByRole("heading", { level: 1, name: eventTitle })).toBeVisible();
  await expectAccessible(page, "evento");

  await page.getByRole("button", { name: /^Ver lugares/ }).click();
  await page.getByRole("button", { name: "Assento 1, fileira A, livre" }).click();
  await expect(page.getByRole("button", { name: "Assento 1, fileira A, selecionado" })).toBeVisible();
  await expectAccessible(page, "mapa de assentos");

  await page.getByRole("button", { name: "Avançar para pagamento" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Finalizar compra" })).toBeVisible();
  await expect(page.getByText("Assento A1")).toBeVisible();
  await expectAccessible(page, "checkout");

  await page.getByRole("button", { name: "Simular pagamento aprovado" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Compra confirmada" })).toBeVisible();
  await expectAccessible(page, "confirmação");

  await page.getByRole("link", { name: "Ver meu ingresso" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Meus ingressos" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: eventTitle })).toBeVisible();
  await expectAccessible(page, "meus ingressos");

  await page.getByRole("button", { name: "Ver QR code" }).click();
  const qrCode = page.getByRole("img", { name: /^QR code do ingresso / });
  await expect(qrCode).toBeVisible();
  await expectAccessible(page, "ingresso aberto");
  const ticketCode = (await qrCode.locator("title").textContent())!.replace("QR code do ingresso ", "");

  const gateContext = await browser.newContext();
  const gate = await gateContext.newPage();
  await gate.goto("/login");
  await login(gate, "GATEKEEPER");
  await gate.getByRole("button", { name: `Abrir portaria de ${eventTitle}` }).click();
  await gate.getByRole("button", { name: "Digitar código" }).first().click();

  const validateTicket = async () => {
    await gate.getByLabel("Código do ingresso").fill(ticketCode);
    await gate.getByRole("button", { name: "Validar ingresso" }).click();
  };

  await validateTicket();
  const accepted = gate.getByRole("alertdialog", { name: "Válido", exact: true });
  await expect(accepted).toContainText("Cliente E2E");
  await expect(accepted).toContainText("Assento A1");
  await expectAccessible(gate, "portaria: válido");
  await gate.getByRole("button", { name: "Ler próximo" }).click();

  await validateTicket();
  await expect(gate.getByRole("alertdialog", { name: "Já utilizado" })).toBeVisible();
  await expectAccessible(gate, "portaria: já utilizado");

  await gateContext.close();
});
