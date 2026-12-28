import { expect, test } from "@playwright/test";

const button = (p, name) => p.getByRole("button", { name, exact: true });
const status = (p, name) => p.getByText(name, { exact: true }).first();
async function confirm(p, name) {
  await button(p, name).click();
  await button(p, "Confirm").click();
}

test("lost acknowledgement, missing decision, unanimous return and abandonment", async ({
  browser,
  page,
}) => {
  test.setTimeout(90000);
  // Fail at the blocked action instead of exhausting the whole journey.
  page.setDefaultTimeout(15000);
  const other = await browser.newPage({
    locale: "en",
    timezoneId: "America/Sao_Paulo",
  });
  const phone = await browser.newPage({
    locale: "en",
    timezoneId: "Asia/Tokyo",
    viewport: { width: 360, height: 780 },
  });
  for (const guest of [other, phone]) guest.setDefaultTimeout(15000);
  const views = [];
  const commands = [];
  let drop;
  let previous;
  let replay;
  // Simulate a lost Socket.IO acknowledgement without altering the server.
  await page.routeWebSocket(/socket\.io\//, (client) => {
    const server = client.connectToServer();
    client.onMessage((message) => {
      if (typeof message === "string") {
        const command = /^42(\d+)\["game:command",/.exec(message);
        if (command) {
          commands.push(JSON.parse(message.slice(message.indexOf("[")))[1]);
          if (commands.length <= 2) drop = `43${command[1]}[`;
        }
      }
      server.send(message);
    });
    server.onMessage((message) => {
      if (typeof message === "string") {
        if (drop && message.startsWith(drop)) {
          drop = undefined;
          return;
        }
        if (message.startsWith('42["game:view",')) {
          const next = JSON.parse(message.slice(2))[1];
          views.push(next);
          if (next.revision === 0) previous = message;
          if (next.revision > 0 && previous)
            replay = () => client.send(previous);
        }
      }
      client.send(message);
    });
  });
  try {
    await page.goto("http://localhost:3187");
    await page.getByLabel("Nickname").fill("Host");
    await button(page, "Create a private room").click();
    const invite = await page.getByLabel("Invite friends").inputValue();
    await button(page, "Set up match").click();
    for (const [i, p] of [other, phone].entries()) {
      await p.goto(invite);
      await p.getByLabel("Nickname").fill(`Player ${i}`);
      await button(p, "Join the room").click();
      await expect(button(p, "I’m ready")).toBeVisible();
    }
    const pages = [page, other, phone];
    // Joining also resets readiness. Wait until the host receives the final roster.
    await expect(status(page, "Player 1")).toBeVisible();
    await Promise.all(pages.map((p) => button(p, "I’m ready").click()));
    await expect(button(page, "Start match")).toBeEnabled();
    await confirm(page, "Start match");
    for (const i of [2, 3, 4])
      await page.locator(".roles button").nth(i).click();
    await confirm(page, "Submit preferences");
    await expect.poll(() => commands.length, { timeout: 20000 }).toBe(2);
    expect(commands[0]).toEqual(commands[1]);
    expect(replay).toBeDefined();
    replay();
    await expect(page.locator(".roles")).toHaveCount(0);
    // A reload after a lost acknowledgement must replay the same receipt.
    await page.reload();
    await expect.poll(() => commands.length).toBe(3);
    expect(commands[2]).toEqual(commands[0]);
    await expect(page.locator(".tabletop")).toContainText(
      "Choice saved. Waiting for the others.",
    );
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.keys(sessionStorage).some((k) => k.startsWith("pending:")),
        ),
      )
      .toBe(false);
    await phone.goto("about:blank");
    await expect(status(page, "Match paused")).toBeVisible();
    await expect(button(page, "Confirm my return")).toBeDisabled();
    const room = page.url();
    await phone.goto(room);
    await expect(button(phone, "Confirm my return")).toBeEnabled();
    await button(phone, "Confirm my return").click();
    await button(page, "Confirm my return").click();
    await expect(status(page, "Match paused")).toBeVisible();
    await expect(button(other, "Abandon match")).toHaveCount(0);
    await button(other, "Confirm my return").click();
    await expect(button(page, "Pause match")).toBeEnabled();
    await expect(page.locator(".roles")).toHaveCount(0);
    await expect(phone.locator(".roles button")).toHaveCount(10);
    await confirm(page, "Pause match");
    await expect(status(phone, "Match paused")).toBeVisible();
    await button(page, "Abandon match").click();
    await button(page, "Cancel").click();
    await expect(status(page, "Match paused")).toBeVisible();
    // Preserve a pending private choice while the guest misses both transitions.
    const phoneKey = await phone.evaluate((command) => {
      const roomId = new URL(location.href).searchParams.get("room");
      const key = `pending:${roomId}:guest:${command.matchId}`;
      sessionStorage.setItem(key, JSON.stringify(command));
      return key;
    }, commands[0]);
    await phone.goto("about:blank");
    await confirm(page, "Abandon match");
    for (const p of [page, other]) {
      await expect(status(p, "Match abandoned")).toBeVisible();
      await expect(p.locator(".tabletop")).toHaveCount(0);
      await expect(p.getByText(/Victory goes to/)).toHaveCount(0);
    }
    await confirm(page, "Play again");
    await expect(button(other, "I’m ready")).toBeEnabled();
    await phone.goto(room);
    await expect(button(phone, "I’m ready")).toBeEnabled();
    await expect
      .poll(() => phone.evaluate((k) => sessionStorage.getItem(k), phoneKey))
      .toBeNull();
    expect(views.length).toBeGreaterThan(0);
    for (const view of views) {
      expect(view).not.toHaveProperty("deck");
      expect(view).not.toHaveProperty("rankings");
      for (const player of view.players) {
        expect(player).not.toHaveProperty("hand");
        expect(player).not.toHaveProperty("rankings");
      }
    }
  } finally {
    await other.close();
    await phone.close();
  }
});
