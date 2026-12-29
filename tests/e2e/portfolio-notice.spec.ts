import { expect, test } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("o aviso de portfólio aparece só na primeira visita", async ({ page }) => {
  const notice = page.getByRole("dialog", { name: "Este site é um portfólio" });

  await page.goto("/login");
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Entendi" }).click();
  await expect(notice).toBeHidden();

  await page.reload();
  // O preenchimento só funciona com a página hidratada, quando o aviso já teria aberto.
  await expect(async () => {
    await page
      .getByRole("region", { name: "Contas de teste" })
      .getByRole("button")
      .first()
      .click({ timeout: 2_000 });
    await expect(page.getByLabel("E-mail")).not.toHaveValue("", { timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  await expect(notice).toBeHidden();
});
