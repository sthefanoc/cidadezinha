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

test("reconnect with 51 missed messages pages from the latest batch", async ({
  page,
}) => {
  const { Pool } = await import("pg");
  const connectionString =
    process.env.TEST_DATABASE_URL ?? "postgresql://localhost/cidadezinha_test";
  expect(new URL(connectionString).pathname).toBe("/cidadezinha_test");
  const db = new Pool({ connectionString });
  try {
    await page.addInitScript(() => {
      const Native = WebSocket;
      window.WebSocket = class extends Native {
        constructor(...args) {
          super(...args);
          window.disconnectRoom = () => this.close();
        }
      };
    });
    await page.goto("http://localhost:3187");
    await page.getByLabel("Nickname").fill("Lia");
    await button(page, "Create a private room").click();
    await button(page, "Chat").click();
    await page.getByLabel("Message", { exact: true }).fill("cached");
    await button(page, "Send").click();
    await expect(page.getByText("cached")).toBeVisible();
    const id = new URL(page.url()).searchParams.get("room");
    await page.context().setOffline(true);
    await page.evaluate(() => window.disconnectRoom());
    await expect(button(page, "Refresh room")).toBeVisible();
    await db.query(
      `INSERT INTO messages(room_id,sequence,guest_id,client_message_id,body)
 SELECT room_id,n,guest_id,gen_random_uuid()::text,'missed '||n FROM members CROSS JOIN generate_series(2,52) n WHERE room_id=$1`,
      [id],
    );
    await page.context().setOffline(false);
    await button(page, "Earlier messages").click({ timeout: 15000 });
    await expect(page.getByRole("log").locator("p")).toHaveCount(52);
    await expect(page.getByText("missed 2", { exact: true })).toBeVisible();
  } finally {
    await db.end();
  }
});
