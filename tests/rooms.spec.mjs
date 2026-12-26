import { test, expect } from "@playwright/test";

test("private invitation, live roster, seat recovery and revocation", async ({
  browser,
  page,
}) => {
  await page.goto("http://localhost:3187");
  await page.getByLabel("Nickname").fill("Ana");
  await page.getByRole("button", { name: "Create a private room" }).click();
  const invite = page.getByRole("textbox", { name: "Invite friends" });
  await expect(invite).toBeVisible();
  const link = await invite.inputValue();
  expect(link).toMatch(/\/#invite=[\w-]{22}$/);
  const friend = await browser.newPage({
    locale: "pt-PT",
    viewport: { width: 360, height: 800 },
  });
  await friend.goto("http://localhost:3187/");
  await friend.getByLabel("Apelido").fill("Bia");
  await friend.goto(link);
  await expect(friend.getByLabel("Apelido")).toHaveValue("Bia");
  await expect(
    friend.getByRole("heading", { name: "Você recebeu um convite" }),
  ).toBeVisible();
  expect(new URL(friend.url()).hash).toBe("");
  await friend.getByRole("button", { name: "Entrar na sala" }).click();
  await expect(friend.getByText("Ana", { exact: true })).toBeVisible();
  await expect(page.getByText("Bia", { exact: true })).toBeVisible();
  await expect(
    friend.getByRole("button", { name: "Revogar link" }),
  ).toHaveCount(0);
  await friend.reload();
  await expect(friend.getByText("Bia", { exact: true })).toBeVisible();
  expect(
    await friend.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBe(true);
  await page.getByRole("button", { name: "Revoke link" }).click();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Invite revoked.")).toBeVisible();
  await friend.route("**/api/rooms/*", (route) => route.abort(), { times: 1 });
  await friend.reload();
  await friend.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(friend.getByText("Bia", { exact: true })).toBeVisible();
  await friend.context().clearCookies();
  await friend.reload();
  await expect(friend.getByRole("alert")).toContainText("Sala indisponível");
  await friend.goto(link);
  await friend.getByLabel("Apelido").fill("Bia");
  await friend.getByRole("button", { name: "Entrar na sala" }).click();
  await expect(friend.getByRole("alert")).toContainText("Sala indisponível");
  await friend.close();
});
