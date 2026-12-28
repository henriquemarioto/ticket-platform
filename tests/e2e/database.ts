const DEFAULT_DATABASE_URL =
  "postgresql://postgres:password@localhost:5433/ticket_platform_e2e?schema=public";

export const databaseUrl = process.env.E2E_DATABASE_URL || DEFAULT_DATABASE_URL;

if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(databaseUrl).hostname)) {
  throw new Error("Os testes E2E gravam no banco e só podem rodar contra um PostgreSQL local.");
}
