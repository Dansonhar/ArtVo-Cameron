import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/* Focused checks on the scroll films: what reduced motion leaves on the
   page, what the docked Tickets button may cover on phones, that the valley
   frames really draw, where the section links land, and that the header's
   tone lock does not follow the visitor off the home page. */

async function stepTo(page: Page, y: number) {
  // step there like a visitor would, so scroll-linked scenes follow
  const from = await page.evaluate(() => window.scrollY);
  for (let k = 1; k <= 8; k++) {
    await page.evaluate(
      (v) => window.scrollTo(0, v),
      from + ((y - from) * k) / 8,
    );
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(200);
}

test("reduced motion leaves nothing sticky on the home page", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".valley-film")).toHaveClass(/is-static/);
  await expect(page.locator(".moon-film")).toHaveClass(/is-static/);
  const sticky = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("main *")]
      .filter((el) => getComputedStyle(el).position === "sticky")
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`),
  );
  expect(sticky).toEqual([]);
});

for (const [width, height] of [
  [390, 664],
  [320, 568],
] as const) {
  test(`phones ${width}x${height}: the Tickets dock never holds a link or button under it`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    for (const route of ["/", "/#/visit"]) {
      await page.goto(route);
      await page.waitForTimeout(600);
      const max = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      // the links and buttons of the page under the dock, by index
      const covered = () =>
        page.evaluate(() => {
          const dock = document
            .querySelector(".ticket-dock")
            ?.getBoundingClientRect();
          if (!dock || dock.height === 0) return [];
          const hits: { i: number; top: number }[] = [];
          const all = document.querySelectorAll<HTMLElement>(
            "main a[href], main button, main summary",
          );
          all.forEach((el, i) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            const s = getComputedStyle(el);
            if (s.visibility === "hidden" || s.pointerEvents === "none") return;
            const x =
              Math.min(r.right, dock.right) - Math.max(r.left, dock.left);
            const y =
              Math.min(r.bottom, dock.bottom) - Math.max(r.top, dock.top);
            if (x > 8 && y > 8) hits.push({ i, top: Math.round(r.top) });
          });
          return hits;
        });
      for (const f of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) {
        await stepTo(page, Math.round(max * f));
        const under = await covered();
        if (!under.length) continue;
        // passing under it is fine; staying under it while the page
        // scrolls on is not
        await stepTo(page, Math.min(max, Math.round(max * f) + 160));
        const still = await covered();
        const stuck = still.filter((s) =>
          under.some((u) => u.i === s.i && Math.abs(u.top - s.top) < 20),
        );
        expect(stuck, `${route} at ${f}`).toEqual([]);
      }
      // and at the very end, where it cannot scroll on, nothing is under it
      await stepTo(page, max);
      expect(await covered(), `${route} at the end`).toEqual([]);
    }
  });
}

test("the valley frames draw once the journey is reached", async ({ page }) => {
  test.slow();
  await page.goto("/");
  const framesOn = await page.evaluate(() => {
    const net = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    return (
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !net?.saveData &&
      !/^(slow-2g|2g|3g)$/.test(net?.effectiveType ?? "") &&
      !/film=/.test(location.search)
    );
  });
  test.skip(!framesOn, "frames are off for this visitor");
  const top = await page
    .locator("#day-night")
    .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await stepTo(page, top);
  // some pixel of the painted valley is not transparent
  await expect
    .poll(
      () =>
        page.locator(".vf-val-film").evaluate((c: HTMLCanvasElement) => {
          if (!c.width || !c.height) return false;
          const ctx = c.getContext("2d");
          if (!ctx) return false;
          const { data } = ctx.getImageData(0, 0, c.width, c.height);
          for (let i = 3; i < data.length; i += 4 * 97)
            if (data[i] > 0) return true;
          return false;
        }),
      { timeout: 20_000 },
    )
    .toBe(true);
  await expect(page.locator(".vf-val-film")).toHaveCSS("opacity", "1");
});

for (const [hash, heading] of [
  ["#/day-night", "#day-night h2"],
  ["#/moonrise", "#moonrise h3"],
  ["#/discover/artvo-gallery", "#gallery-title"],
] as const) {
  test(`${hash} lands with its heading in view`, async ({ page }) => {
    await page.goto("/" + hash);
    const title = page.locator(heading);
    await expect(title).toBeInViewport({ ratio: 1 });
    // clear of the header: its top is below the header's buttons
    await expect
      .poll(() => title.evaluate((el) => el.getBoundingClientRect().top))
      .toBeGreaterThanOrEqual(56);
  });
}

test("leaving the home page releases the header's tone lock", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.locator(".float-header");
  const top = await page
    .locator("#day-night")
    .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await stepTo(page, top + 200);
  await expect(header).toHaveAttribute("data-tone-lock", "");
  // Business holds no tone of its own at its top: no lock may be left
  await page.evaluate(() => (window.location.hash = "#/business"));
  await expect(page.locator("#business-title")).toBeVisible();
  await expect(header).not.toHaveAttribute("data-tone-lock");
});

/* At the very end of a page nothing can scroll out from under the header,
   so no heading, link or button may rest under its buttons and logo. */
for (const [route, width, height] of [
  ["/", 390, 664],
  ["/", 360, 640],
  ["/", 1440, 900],
  ["/#/visit", 1440, 900],
] as const) {
  test(`${route} at ${width}x${height}: the end of the page rests clear of the header`, async ({
    page,
  }, testInfo) => {
    // each size in the project that matches it: phones on the touch one
    test.skip(width < 700 !== (testInfo.project.name === "mobile"));
    await page.setViewportSize({ width, height });
    await page.goto(route);
    await page.waitForTimeout(600);
    const max = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    await stepTo(page, max);
    const under = await page.evaluate(() => {
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== "hidden"
          ? r
          : null;
      };
      const pieces = [
        ...document.querySelectorAll(
          ".site-header a, .site-header button, .site-header img",
        ),
      ]
        .map(visible)
        .filter((r): r is DOMRect => !!r);
      const hits: string[] = [];
      document
        .querySelectorAll(
          "main h1, main h2, main h3, main a[href], main button, main summary",
        )
        .forEach((el) => {
          const r = visible(el);
          if (!r) return;
          // a faded title (the stack's, as it bows out) is not in the way
          for (let a: Element | null = el; a; a = a.parentElement)
            if (Number(getComputedStyle(a).opacity) < 0.1) return;
          const hit = pieces.some(
            (p) =>
              Math.min(r.right, p.right) - Math.max(r.left, p.left) > 4 &&
              Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top) > 4,
          );
          if (hit) hits.push((el.textContent || "").trim().slice(0, 40));
        });
      return hits;
    });
    expect(under).toEqual([]);
  });
}
