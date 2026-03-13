import { test, expect } from "@playwright/test";

test.describe("Recording page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows microphone selector with label", async ({ page }) => {
    // The MicrophoneSelector renders a label "Microfone:" when devices are available,
    // or a fallback message. Either way we check for the label or the fallback.
    const label = page.locator('label[for="mic-select"]');
    const fallback = page.getByText("Nenhum microfone detectado");

    const labelVisible = await label.isVisible().catch(() => false);
    const fallbackVisible = await fallback.isVisible().catch(() => false);

    expect(labelVisible || fallbackVisible).toBe(true);
  });

  test("shows Iniciar Gravação button when idle", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Iniciar Gravação" })
    ).toBeVisible();
  });

  test("transcription area shows placeholder text", async ({ page }) => {
    await expect(
      page.getByText("A transcrição aparecerá aqui em tempo real...")
    ).toBeVisible();
  });

  test("microphone selector has correct id when devices are present", async ({
    page,
  }) => {
    // If the browser grants device enumeration the select should have id mic-select.
    // If no devices are detected the select won't render, so we check conditionally.
    const select = page.locator("#mic-select");
    const selectExists = (await select.count()) > 0;

    if (selectExists) {
      await expect(select).toBeVisible();
    } else {
      // Fallback: ensure the "no microphone" message is shown instead
      await expect(
        page.getByText("Nenhum microfone detectado")
      ).toBeVisible();
    }
  });
});
