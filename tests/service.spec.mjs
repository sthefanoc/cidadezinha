import { test, expect } from "@playwright/test";
test("production browser completes HTTP and socket probes", async ({
  page,
}) => {
  await page.goto("http://localhost:3187");
  await expect(page.locator("html")).toHaveAttribute("data-service", "ready");
});
