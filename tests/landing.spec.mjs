import { expect, test } from "@playwright/test";

test("landing explains goals, animates Ana’s Round 1, browses v1 catalog and translates cleanly", async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    locale: "pt-BR",
    viewport: { width: 1280, height: 800 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  const failedResponses = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() >= 400)
      failedResponses.push(`${res.status()} ${res.url()}`);
  });

  try {
    await page.goto("http://localhost:3187/");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page.locator("html")).toHaveAttribute("data-service", "ready");

    // Verify favicon link and that its SVG asset responds 200 OK
    const iconHref = await page
      .locator('link[rel="icon"]')
      .getAttribute("href");
    expect(iconHref).toBe("/art/categories/commerce.svg");
    const iconRes = await page.request.get(`http://localhost:3187${iconHref}`);
    expect(iconRes.status()).toBe(200);

    // Cookie seat persistence notice stays wired via aria-describedby below primary submit button
    const nickname = page.getByLabel("Apelido");
    await expect(nickname).toHaveAttribute("aria-describedby", "cookie");
    const submitBtn = page.getByRole("button", { name: "Criar sala privada" });
    const cookieNotice = page.locator("#cookie");
    const submitBox = await submitBtn.boundingBox();
    const cookieBox = await cookieNotice.boundingBox();
    expect(submitBox && cookieBox && cookieBox.y > submitBox.y).toBe(true);

    // Hero jump navigation & 3-pillar overview in pt-BR
    await expect(
      page.getByRole("link", { name: "Como funciona" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Como Cidadezinha funciona" }),
    ).toBeVisible();
    await expect(
      page.getByText(/Cada grupo de 3 provas vira à noite um escândalo/),
    ).toBeVisible();

    // Bakery / Padaria visible on initial load for regression compatibility
    await expect(page.getByRole("heading", { name: "Padaria" })).toBeVisible();

    // Walkthrough starts playing when prefers-reduced-motion is no-preference and auto-advances
    const pauseBtn = page.getByRole("button", {
      name: "Pausar demonstração",
    });
    await expect(pauseBtn).toBeVisible();
    await expect(
      page.getByRole("tab", { name: /Gazeta da manhã/ }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("tab", { name: /Papéis secretos/ }),
    ).toHaveAttribute("aria-selected", "true", { timeout: 7000 });

    // Switch to English in-place without reload and verify keyboard navigation across all 5 phases
    let navigations = 0;
    page.on("framenavigated", () => navigations++);
    await page.getByRole("button", { name: "English" }).click();
    expect(navigations).toBe(0);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { name: "How Cidadezinha works" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bakery" })).toBeVisible();

    // Phase 2 (Secret Roles): Ana's 3 ranked roles from manual (Mayor > Councilor > Bar Owner)
    await expect(page.getByText("1. Mayor")).toBeVisible();
    await expect(page.getByText("2. Councilor")).toBeVisible();
    await expect(page.getByText("3. Bar Owner")).toBeVisible();

    // Keyboard ArrowRight to Phase 3 (Business Hours), Phase 4 (Town Council), Phase 5 (Night Settlement)
    const tab2 = page.getByRole("tab", { name: /Secret Roles/ });
    await tab2.focus();
    await page.keyboard.press("ArrowRight");
    const tab3 = page.getByRole("tab", { name: /Business Hours/ });
    await expect(tab3).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Mayor names Entertainment")).toBeVisible();
    await expect(page.getByText("Builds Bandstand (−2 coins)")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    const tab4 = page.getByRole("tab", { name: /Town Council/ });
    await expect(tab4).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByText(/I’ll pay for the project if one of you joins me/),
    ).toBeVisible();
    await expect(page.getByText("★ 5 Prestige")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    const tab5 = page.getByRole("tab", { name: /Night Settlement/ });
    await expect(tab5).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("8 coins", { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        /6 start \+ 2 turn − 2 Bandstand − 1 pledge \+ 1 council \+ 1 festival \+ 1 Mayor = 8 coins/,
      ),
    ).toBeVisible();
    await expect(
      page.getByText(/1 \/ 3 evidence · Scandal meter: 3 evidence = −2 ★/),
    ).toBeVisible();

    // 3-Deck Catalog Sampler: filter Developments by category, then switch to Roles and Headlines
    await expect(page.locator(".catalog-dev-card")).toHaveCount(30);
    await page.getByRole("button", { name: "Underworld" }).click();
    await expect(page.locator(".catalog-dev-card")).toHaveCount(5);
    await expect(
      page.getByRole("heading", { name: "Speakeasy" }),
    ).toBeVisible();
    await expect(
      page.getByText(/Adds one evidence token each night/).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "All (30)" }).click();
    await expect(page.locator(".catalog-dev-card")).toHaveCount(30);

    const devTab = page.getByRole("tab", { name: "Developments (30)" });
    await devTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("tab", { name: "Town Roles (10)" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".catalog-role-card")).toHaveCount(10);
    await expect(
      page.getByRole("heading", { name: "Police Chief" }),
    ).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("tab", { name: "Gazette Headlines (15)" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".catalog-headline-card")).toHaveCount(15);
    await expect(
      page.getByRole("heading", { name: "June festival fills the square" }),
    ).toBeVisible();

    // Switch back to Developments so all 30 building SVGs are verified too
    await devTab.click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.images).every(
            (img) => img.complete && img.naturalWidth > 0,
          ),
        ),
      )
      .toBe(true);

    // Desktop zero horizontal overflow & screenshot
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath("landing-desktop-en.png"),
      fullPage: true,
    });

    expect(errors).toEqual([]);
    expect(failedResponses).toEqual([]);
  } finally {
    await page.close();
  }
});

test("mobile 360x800 with prefers-reduced-motion starts paused, keeps >=44px targets and zero overflow", async ({
  browser,
}, info) => {
  const mobile = await browser.newPage({
    locale: "pt-BR",
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  try {
    await mobile.goto("http://localhost:3187/");
    await expect(mobile.locator("html")).toHaveAttribute(
      "data-service",
      "ready",
    );

    // Starts paused in reduced-motion mode and does not auto-advance
    const playBtn = mobile.getByRole("button", {
      name: "Reproduzir demonstração",
    });
    await expect(playBtn).toBeVisible();
    await expect(mobile.locator(".walkthrough-progress")).toHaveCount(0);
    await mobile.waitForTimeout(4800);
    await expect(
      mobile.getByRole("tab", { name: /Gazeta da manhã/ }),
    ).toHaveAttribute("aria-selected", "true");

    // Explicit Play under reduced-motion advances discrete steps without CSS progress motion, and Pause halts
    await playBtn.click();
    const pauseBtn = mobile.getByRole("button", {
      name: "Pausar demonstração",
    });
    await expect(pauseBtn).toBeVisible();
    await expect(mobile.locator(".walkthrough-progress")).toHaveCount(0);
    await expect(
      mobile.getByRole("tab", { name: /Papéis secretos/ }),
    ).toHaveAttribute("aria-selected", "true", { timeout: 7000 });
    await pauseBtn.click();
    await expect(playBtn).toBeVisible();
    await mobile.waitForTimeout(4800);
    await expect(
      mobile.getByRole("tab", { name: /Papéis secretos/ }),
    ).toHaveAttribute("aria-selected", "true");

    // Keyboard focus-visible ring is visible
    const howLink = mobile.getByRole("link", { name: "Como funciona" });
    await mobile.keyboard.press("Tab");
    await howLink.focus();
    const outlineStyle = await howLink.evaluate(
      (el) => getComputedStyle(el).outlineStyle,
    );
    expect(outlineStyle).not.toBe("none");

    // All visible interactive controls on landing meet >= 44x44px target size
    const undersized = await mobile.evaluate(() => {
      const controls = document.querySelectorAll(
        "button, .hero-jump-link, input.field",
      );
      const bad = [];
      for (const el of controls) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        if (rect.height < 43.5 || rect.width < 43.5) {
          bad.push(
            `${el.tagName}:${el.textContent?.trim().slice(0, 24)} (${Math.round(rect.width)}x${Math.round(rect.height)})`,
          );
        }
      }
      return bad;
    });
    expect(undersized).toEqual([]);

    // Zero horizontal overflow at 360x800 across all 3 catalog decks
    for (const deckName of [
      "Construções (30)",
      "Papéis (10)",
      "Manchetes (15)",
    ]) {
      await mobile.getByRole("tab", { name: deckName }).click();
      expect(
        await mobile.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }

    await mobile.getByRole("tab", { name: "Construções (30)" }).click();
    await mobile.screenshot({
      path: info.outputPath("landing-mobile-pt.png"),
      fullPage: true,
    });
  } finally {
    await mobile.close();
  }
});
