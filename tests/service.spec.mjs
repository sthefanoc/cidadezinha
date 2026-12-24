import { test, expect } from "@playwright/test";
test("production browser completes HTTP and socket probes", async ({
  page,
}) => {
  await page.goto("http://localhost:3187");
  await expect(page.locator("html")).toHaveAttribute("data-service", "ready");
});

test.use({ locale: "pt-PT" });
test("Portuguese variants map to pt-BR and explicit choice persists", async ({
  page,
}) => {
  await page.goto("http://localhost:3187");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { name: "Padaria" })).toBeVisible();
  await expect(html).toHaveAttribute("data-service", "ready");
  let reloads = 0;
  page.on("framenavigated", () => reloads++);
  await page.getByRole("button", { name: "English" }).click();
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Bakery" })).toBeVisible();
  expect(reloads).toBe(0);
  await page.reload();
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: /Português/ }).click();
  await expect(page.getByRole("heading", { name: "Padaria" })).toBeVisible();
});
