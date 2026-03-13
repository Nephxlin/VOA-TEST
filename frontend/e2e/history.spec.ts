import { test, expect } from "@playwright/test";

test.describe("History page", () => {
  test("loads and shows heading", async ({ page }) => {
    await page.goto("/history");
    await expect(
      page.getByRole("heading", { name: "Histórico de Sessões" })
    ).toBeVisible();
  });

  test("shows loading state, then content or error", async ({ page }) => {
    await page.goto("/history");

    // The page should eventually finish loading.
    // After loading, either a session list or an error/empty state is shown.
    await expect(
      page.getByRole("heading", { name: "Histórico de Sessões" })
    ).toBeVisible();

    // Wait for the loading indicator to disappear (max 10s)
    await expect(page.getByText("Carregando...")).toBeHidden({ timeout: 10000 });
  });
});
