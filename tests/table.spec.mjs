import { test, expect } from "@playwright/test";

const button = (p, name) => p.getByRole("button", { name, exact: true });
async function commit(page, name) {
  await button(page, name).click();
  await button(page, "Confirm").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

for (const seats of [3, 8])
  test(`a private table with ${seats} guests plays six rounds and returns to a fresh lobby`, async ({
    browser,
    page,
  }, info) => {
    test.setTimeout(300000);
    const pages = [
      page,
      await browser.newPage({
        locale: "en",
        viewport: { width: 360, height: 780 },
        reducedMotion: "reduce",
      }),
      await browser.newPage({ locale: "en" }),
    ];
    async function capture(p, stage) {
      if (seats === 3 && pages.indexOf(p) < 2)
        await p.screenshot({
          path: info.outputPath(stage + pages.indexOf(p) + ".png"),
          fullPage: true,
        });
      expect(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      ).toBe(true);
    }
    try {
      while (pages.length < seats)
        pages.push(await browser.newPage({ locale: "en" }));
      await page.goto("http://localhost:3187");
      await page.getByLabel("Nickname").fill("Ana");
      await button(page, "Create a private room").click();
      const invite = await page.getByLabel("Invite friends").inputValue();
      await button(page, "Set up match").click();
      for (const [index, guest] of pages.slice(1).entries()) {
        await guest.goto(invite);
        await guest.getByLabel("Nickname").fill("Guest " + (index + 1));
        await button(guest, "Join the room").click();
        await expect(guest.getByText("Ana", { exact: true })).toBeVisible();
      }
      await Promise.all(pages.map((p) => button(p, "I’m ready").click()));
      await commit(page, "Start match");
      for (let round = 1; round <= 6; round++) {
        await Promise.all(
          pages.map(async (p) => {
            await expect(p.locator(".roles button")).toHaveCount(10);
            if (round === 1) {
              await expect(p.locator(".roles img")).toHaveCount(10);
              await expect(p.locator(".cover")).toBeVisible();
              await expect
                .poll(() =>
                  p.evaluate(() =>
                    Array.from(document.images).every(
                      (i) => i.complete && i.naturalWidth > 0,
                    ),
                  ),
                )
                .toBe(true);
              await capture(p, "ranking");
              if (p === pages[1]) {
                await button(p, "Chat").click();
                await expect(p.getByRole("log")).toBeVisible();
                const pressed = p.locator(
                  '.tray-tabs button[aria-pressed="true"]',
                );
                await expect(pressed).toHaveCount(0);
                await p.setViewportSize({ width: 1024, height: 780 });
                await expect(pressed).toHaveText("Town");
                await p.setViewportSize({ width: 360, height: 780 });
                await expect(pressed).toHaveCount(0);
                await button(p, "Town").click();
                await expect(pressed).toHaveText("Town");
                await expect(p.getByRole("log")).toHaveCount(0);
              }
              if (p === page) {
                await button(p, "Português").focus();
                await p.keyboard.press("Enter");
                await p.getByText("Como jogar", { exact: true }).click();
                await expect(
                  p.getByText(/Cada comércio em funcionamento/),
                ).toBeVisible();
                await p.getByText("Como jogar", { exact: true }).click();
                await p
                  .getByText("Registro da cidade", { exact: true })
                  .click();
                await expect(p.locator("aside ol li").first()).toContainText(
                  await p.locator(".gazette h2").innerText(),
                );
                await p
                  .getByText("Registro da cidade", { exact: true })
                  .click();
                await expect(button(p, "Minha mão (3)")).toBeVisible();
                await button(p, "English").click();
              }
              await button(p, "My hand (3)").click();
              await expect(p.locator(".cards article")).toHaveCount(3);
              await expect(p.locator(".building")).toHaveCount(3);
              await capture(p, "hand");
              await button(p, "Town").click();
            }
            for (const i of [0, 1, 2])
              await p.locator(".roles button").nth(i).click();
            if (round === 1) {
              await button(p, "Submit preferences").click();
              await button(p, "Cancel").click();
              await expect(
                p.locator(".roles button[aria-pressed=true]"),
              ).toHaveCount(3);
            }
            await commit(p, "Submit preferences");
            await expect(p.locator(".roles")).toHaveCount(0);
          }),
        );
        for (let turn = 0; turn < seats; turn++) {
          const actor = await Promise.any(
            pages.map(async (p) => {
              await button(p, "Pass and end turn").waitFor({ timeout: 15000 });
              return p;
            }),
          );
          if (round === 1) await capture(actor, "business");
          const power = actor
            .getByRole("button", { name: /^Use power/ })
            .first();
          if (await power.count()) {
            await power.click();
            await button(actor, "Confirm").click();
            await expect(power).toHaveCount(0);
          }
          const build = actor.getByRole("button", { name: /^Build / }).first();
          if (await build.count()) {
            await build.click();
            await button(actor, "Confirm").click();
          } else await commit(actor, "Pass and end turn");
          await expect(button(actor, "Pass and end turn")).toHaveCount(0);
        }
        await Promise.all(
          pages.map(async (p) => {
            await expect(button(p, "Keep my coins")).toBeVisible();
            if (round === 1) await capture(p, "council");
            await commit(
              p,
              (await button(p, "Contribute one coin").count())
                ? "Contribute one coin"
                : "Keep my coins",
            );
          }),
        );
      }
      for (const p of pages) {
        await expect(p.getByText(/Victory goes to/)).toBeVisible();
        await capture(p, "results");
        await expect(p.locator(".districts dl")).toHaveCount(seats);
        expect(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        ).toBe(true);
      }
      await commit(page, "Play again");
      await expect(button(page, "I’m ready")).toBeVisible();
      await expect(page.locator(".tabletop")).toHaveCount(0);
    } finally {
      await Promise.all(pages.slice(1).map((p) => p.close()));
    }
  });
