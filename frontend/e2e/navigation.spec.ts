import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
  test("page loads with correct heading", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Gravação de Consulta" })
    ).toBeVisible();
  });

  test("can navigate to history page via nav link", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Histórico" }).click();
    await expect(
      page.getByRole("heading", { name: "Histórico de Sessões" })
    ).toBeVisible();
  });

  test("can navigate back to recording page from history", async ({ page }) => {
    await page.goto("/history");
    await expect(
      page.getByRole("heading", { name: "Histórico de Sessões" })
    ).toBeVisible();

    await page.getByRole("link", { name: "Gravar" }).click();
    await expect(
      page.getByRole("heading", { name: "Gravação de Consulta" })
    ).toBeVisible();
  });
});
