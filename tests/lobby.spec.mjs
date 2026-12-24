import { test, expect } from "@playwright/test";
const button = (p, name) => p.getByRole("button", { name, exact: true });
test("three friends chat, change rules and start in two languages", async ({
  browser,
  page,
}) => {
  const bia = await browser.newPage({
    locale: "pt-BR",
    viewport: { width: 360, height: 800 },
  });
  const caio = await browser.newPage({ locale: "en" });
  try {
    await page.goto("http://localhost:3187");
    await page.getByLabel("Nickname").fill("Ana");
    await button(page, "Create a private room").click();
    const link = await page.getByLabel("Invite friends").inputValue();
    await button(page, "Set up match").click();
    await expect(button(page, "Start match")).toBeDisabled();
    await bia.goto(link);
    await bia.getByLabel("Apelido").fill("Bia");
    await button(bia, "Entrar na sala").click();
    await button(bia, "Estou pronto").click();
    await expect(button(bia, "Cancelar prontidão")).toBeVisible();
    await caio.goto(link);
    await caio.getByLabel("Nickname").fill("Caio");
    await button(caio, "Join the room").click();
    await expect(button(bia, "Estou pronto")).toBeVisible();
    await button(page, "Chat").click();
    const message = "<b>Vamos construir?</b>";
    await page.getByLabel("Message", { exact: true }).fill(message);
    await button(page, "Send").click();
    await expect(bia.getByText("Mensagens não lidas: 1")).toBeVisible();
    await bia.getByRole("button", { name: /Conversa/ }).click();
    await expect(bia.getByText(message)).toBeVisible();
    await bia.getByLabel("Mensagem", { exact: true }).fill("Sim!");
    await button(bia, "Enviar").click();
    await expect(page.getByText("Sim!")).toBeVisible();
    await caio.reload();
    await button(caio, "Chat").click();
    await expect(caio.getByText("Sim!")).toBeVisible();
    await button(caio, "I’m ready").click();
    await expect(button(caio, "Cancel readiness")).toBeVisible();
    await page.getByLabel("Rules preset").selectOption("tutorial");
    await expect(bia.getByText("Tutorial", { exact: true })).toBeVisible();
    await button(caio, "I’m ready").click();
    await button(page, "I’m ready").click();
    await button(bia, "Estou pronto").click();
    await button(page, "Start match").click();
    await button(page, "Confirm").click();
    await expect(page.getByText("Match started")).toBeVisible();
    await expect(caio.getByText("Match started")).toBeVisible();
    await expect(bia.getByText("Partida iniciada")).toBeVisible();
    expect(
      await bia.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  } finally {
    await bia.close();
    await caio.close();
  }
});
