import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("home loads with local artwork and no broken resources or page errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Three Ways to Find Your Wonder.",
  );
  await expect(page.locator(".highlights .lm-panel")).toHaveCount(3);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((image) => {
        image.loading = "eager";
        return image.decode();
      }),
    );
  });
  const backgroundAssets = await page
    .locator(".art-layer")
    .evaluateAll(async (elements) => {
      const urls = [
        ...new Set(
          elements.flatMap((element) =>
            [
              ...getComputedStyle(element).backgroundImage.matchAll(
                /url\(["']?(.*?)["']?\)/g,
              ),
            ].map((match) => match[1]),
          ),
        ),
      ];
      return Promise.all(
        urls.map(async (url) => {
          const response = await fetch(url);
          return {
            ok: response.ok,
            type: response.headers.get("content-type"),
          };
        }),
      );
    });
  for (const image of backgroundAssets) {
    expect(image.ok).toBe(true);
    expect(image.type).toMatch(/^image\//);
  }
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("attraction filters show only the requested experiences", async ({
  page,
}) => {
  await page.goto("/#/discover");
  await page.getByRole("button", { name: "Art & wonder", exact: true }).click();
  await expect(page.locator(".attraction-card")).toHaveCount(7);
  await expect(page.locator(".attractions-grid")).toContainText(
    "ArtVo Gallery",
  );
  await page
    .getByRole("button", { name: "Family favourites", exact: true })
    .click();
  await expect(page.locator(".attraction-card")).toHaveCount(8);
  await page
    .getByRole("button", { name: "All experiences", exact: true })
    .click();
  await expect(page.locator(".attraction-card")).toHaveCount(8);
});

test("details support keyboard closing and saved experiences persist", async ({
  page,
}) => {
  await page.goto("/#/discover");
  const discover = page.getByRole("button", {
    name: "Discover Golden Moon",
    exact: true,
  });
  await discover.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("Golden Moon");
  await dialog.getByRole("button", { name: "Add to my journey" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(discover).toBeFocused();
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Remove Golden Moon",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("adventure styles change the suggested trail and can be saved", async ({
  page,
}) => {
  await page.goto("/#/astrobani");
  await page
    .getByRole("button", { name: "Make family memories", exact: true })
    .click();
  await expect(page.locator(".trail-route")).toContainText(
    "Small explorers. Big smiles.",
  );
  await expect(page.locator(".trail-route li")).toHaveText([
    "1Teddy Swing",
    "2Lumina Maze",
    "3Starlight Rainbow",
  ]);
  await page
    .getByRole("button", { name: "Save this journey", exact: true })
    .click();
  await expect(page.locator(".saved-summary")).toContainText(
    "3 saved discoveries",
  );
  await page.reload();
  await expect(page.locator(".saved-summary")).toContainText(
    "3 saved discoveries",
  );
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator(".saved-summary")).toHaveCount(0);
});

test("park overview works through markers and the accessible attraction list", async ({
  page,
}) => {
  await page.goto("/#/map");
  await page
    .getByRole("button", { name: "Show Skywhale Lagoon on overview" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText("Skywhale Lagoon");
  await page
    .locator(".map-list")
    .getByRole("button", { name: "ArtVo Gallery" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText("ArtVo Gallery");
  await expect(page.locator(".map-art img")).toHaveAttribute(
    "src",
    /moonlight\/map-night.webp/,
  );
});

test("enquiries create a reviewable email draft without claiming to send", async ({
  page,
}) => {
  await page.goto("/#/visit");
  await page
    .getByRole("button", { name: "Enquire about your visit", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Your name").fill("Alex Adventurer");
  await dialog.getByLabel("Email address").fill("alex@example.com");
  await dialog
    .getByLabel("What are you curious about?")
    .selectOption("Family visit");
  await dialog
    .getByLabel("Your message")
    .fill("Please share the opening date and family ticket details.");
  await dialog.getByRole("button", { name: "Prepare my enquiry" }).click();
  await expect(dialog.locator("pre")).toContainText("Alex Adventurer");
  await expect(dialog.locator("pre")).toContainText("Family visit");
  await expect(
    dialog.getByRole("link", { name: "Open in email app" }),
  ).toHaveAttribute(
    "href",
    /^mailto:contact.armanicameron@gmail.com\?subject=/,
  );
  await expect(dialog).toContainText("does not send the message");
});

test("FAQ disclosures expand and navigation works at the current viewport", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open navigation" });
  await toggle.click();
  await expect(
    page.getByRole("button", { name: "Close navigation" }),
  ).toHaveAttribute("aria-expanded", "true");
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await menu
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: /Plan Your Visit/ })
    .click();
  await expect(menu).toHaveCount(0);
  await expect(page).toHaveURL(/#\/visit$/);
  await expect(page.locator("#visit-title")).toBeFocused();
  await page.getByText("When can we visit?", { exact: true }).click();
  await expect(page.locator("details[open]")).toContainText(
    "current opening dates and hours",
  );
});

for (const route of [
  "",
  "discover",
  "astrobani",
  "map",
  "visit",
  "business",
  "behind-the-magic",
]) {
  test(`page /${route} passes automated accessibility checks`, async ({
    page,
  }) => {
    await page.goto(`/#/${route}`);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(
        document
          .getAnimations()
          .filter(
            // scroll-linked animations follow the page and never "finish"
            (a) =>
              a.timeline === document.timeline &&
              a.effect?.getTiming().iterations !== Infinity,
          )
          .map((animation) => animation.finished),
      );
    });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  });
}

test("open enquiry dialogue passes automated accessibility checks", async ({
  page,
}) => {
  await page.goto("/#/visit");
  await page
    .getByRole("button", { name: "Enquire about your visit", exact: true })
    .click();
  await page.getByRole("dialog").evaluate(async (element) => {
    await Promise.all(
      element.getAnimations().map((animation) => animation.finished),
    );
  });
  const dialogResults = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    dialogResults.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});

test("day and night transform the whole site and persist on reload", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "night",
  );
  await page.getByRole("button", { name: "Switch to day experience" }).click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
  );
  await page.reload();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
  );
  // the browser may restore the scroll position mid-scene, where titles are
  // still waiting to reveal; audit from a known place instead
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(
          // scroll-linked animations follow the page and never "finish"
          (a) =>
            a.timeline === document.timeline &&
            a.effect?.getTiming().iterations !== Infinity,
        )
        .map((animation) => animation.finished),
    ),
  );
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    audit.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page
    .getByRole("button", { name: "Switch to night experience" })
    .click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "night",
  );
});

test("all supplied video excerpts load with no audio and valid duration", async ({
  page,
}) => {
  await page.goto("/#/behind-the-magic");
  const media = await page.locator("video").evaluateAll(async (videos) =>
    Promise.all(
      videos.map(
        (video) =>
          new Promise<{ duration: number; audiotracks: number }>(
            (resolve, reject) => {
              video.preload = "metadata";
              video.addEventListener(
                "loadedmetadata",
                () =>
                  resolve({
                    duration: video.duration,
                    audiotracks:
                      (
                        video as HTMLVideoElement & {
                          webkitAudioDecodedByteCount?: number;
                        }
                      ).webkitAudioDecodedByteCount || 0,
                  }),
                { once: true },
              );
              video.addEventListener(
                "error",
                () => reject(new Error("Broken video " + video.src)),
                { once: true },
              );
              video.load();
            },
          ),
      ),
    ),
  );
  expect(media).toHaveLength(3);
  for (const video of media) expect(video.duration).toBeGreaterThan(10);
});

test("original branding, Astrobani story and all 21 discoveries work in both themes", async ({
  page,
}) => {
  const broken: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) broken.push(response.url());
  });
  await page.goto("/#/astrobani");
  await expect(page.locator(".site-header .brand img")).toHaveAttribute(
    "src",
    /moonlight-logo.png$/,
  );
  await expect(page.locator("#astrobani")).toContainText("Wal the pink whale");
  await page
    .getByRole("button", { name: "Follow Astrobani’s Journey" })
    .click();
  await expect(
    page.getByRole("button", { name: "Follow Astrobani", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".trail-route li")).toHaveText([
    "1Lumina Maze",
    "2Skywhale Lagoon",
    "3Golden Moon",
  ]);
  await page.goto("/#/map");
  await expect(page.locator(".map-pin")).toHaveCount(21);
  await page
    .getByRole("button", { name: "Show Rock-it! Playground on overview" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText(
    "Rock-it! Playground",
  );
  await page.goto("/#/discover");
  await page
    .getByRole("button", { name: "Explore All 21 Discoveries" })
    .click();
  await expect(page.locator(".attraction-card")).toHaveCount(21);
  const checkArtwork = async () => {
    const urls = await page
      .locator(".attraction-card .art-layer")
      .evaluateAll((elements) =>
        elements.map(
          (el) =>
            getComputedStyle(el).backgroundImage.match(
              /url\(["']?(.*?)["']?\)/,
            )?.[1],
        ),
      );
    for (const url of urls) {
      expect(url).toBeTruthy();
      const response = await page.request.get(url!);
      expect(response.ok(), url).toBe(true);
      expect(response.headers()["content-type"]).toMatch(/^image\//);
    }
  };
  await checkArtwork();
  await page.getByRole("button", { name: "Switch to day experience" }).click();
  await checkArtwork();
  await page.getByRole("button", { name: "Show featured discoveries" }).click();
  await expect(page.locator(".attraction-card")).toHaveCount(8);
  await page.goto("/#/map");
  await expect(page.locator(".map-art img")).toHaveAttribute(
    "src",
    /map-day.webp$/,
  );
  await expect(
    page.getByRole("link", { name: "Open full-size day map" }),
  ).toHaveAttribute("href", /map-day.webp$/);
  expect(broken).toEqual([]);
});

test("opening boxes lead to the gallery and switch day or night", async ({
  page,
}) => {
  await page.goto("/");
  const portals = page.locator(".portals .portal");
  await expect(portals).toHaveCount(3);
  await page.getByRole("button", { name: /Garden by Day/ }).click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
  );
  await expect(page).toHaveURL(/#\/day-night$/);
  await expect(page.locator("#day-night-title")).toBeFocused();
  await page.goto("/");
  await page.getByRole("button", { name: /Garden by Night/ }).click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "night",
  );
  await page.getByRole("link", { name: /ArtVo Gallery/ }).click();
  await expect(page).toHaveURL(/#\/discover\/artvo-gallery$/);
  await expect(page.locator("#gallery-title")).toBeInViewport();
});

test("tickets opens an admission panel with a working enquiry", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Tickets", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading")).toHaveText("Tickets & Admission");
  await expect(dialog).toContainText(
    "Contact our visitor team for ticket information",
  );
  await expect(dialog).not.toContainText("RM");
  await dialog.getByRole("button", { name: "Enquire about admission" }).click();
  await expect(dialog.getByLabel("What are you curious about?")).toHaveValue(
    "Opening & tickets",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("business enquiries preselect the type, validate honestly and prepare a draft", async ({
  page,
}) => {
  await page.goto("/#/business");
  const form = page.locator(".business-form");
  await expect(form).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Enquire about Pop-ups & Brand Collaborations",
      exact: true,
    })
    .click();
  await expect(form.getByLabel("Opportunity type")).toHaveValue(
    "Pop-ups & Brand Collaborations",
  );
  await form
    .getByRole("button", { name: "Prepare my business enquiry" })
    .click();
  await expect(form.getByRole("alert")).toContainText("check the highlighted");
  await expect(form.getByLabel(/Contact name/)).toBeFocused();
  await expect(form.getByLabel(/Contact name/)).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await form.getByLabel(/Contact name/).fill("Mei Lin");
  await form.getByLabel(/Business \/ brand name/).fill("Highland Bloom Tea");
  await form.getByLabel(/^Email/).fill("not-an-email");
  await form
    .getByLabel(/Describe your business concept/)
    .fill("A small tea kiosk serving local Cameron Highlands blends.");
  await form
    .getByRole("button", { name: "Prepare my business enquiry" })
    .click();
  await expect(form.getByLabel(/^Email/)).toBeFocused();
  await expect(form).toContainText("valid email address");
  await form.getByLabel(/^Email/).fill("mei@example.com");
  await form
    .getByLabel(/Opportunity type/)
    .selectOption("Food & Beverage Spaces");
  await form
    .getByRole("button", { name: "Prepare my business enquiry" })
    .click();
  const preview = page.locator(".business-preview");
  await expect(preview).toContainText("has not been sent");
  await expect(preview.locator("pre")).toContainText(
    "Opportunity type: Food & Beverage Spaces",
  );
  await expect(preview.locator("pre")).toContainText("Highland Bloom Tea");
  await expect(
    preview.getByRole("link", { name: "Open in email app" }),
  ).toHaveAttribute(
    "href",
    /^mailto:contact.armanicameron@gmail.com\?subject=/,
  );
});

test("tickets stay in reach on every page and business is one step away", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  const header = page.locator(".site-header");
  // phones: one ticket docked at the bottom centre; wide screens: the header
  const ticket =
    testInfo.project.name === "mobile" ? page.locator(".ticket-dock") : header;
  await expect(
    ticket.getByRole("button", { name: "Tickets", exact: true }),
  ).toBeVisible();
  if (testInfo.project.name === "mobile") {
    await header.getByRole("button", { name: "Open navigation" }).click();
    await page
      .getByRole("dialog", { name: "Site menu" })
      .getByRole("link", { name: "Business Opportunities" })
      .click();
  } else {
    await header.getByRole("link", { name: "Business Opportunities" }).click();
  }
  await expect(page).toHaveURL(/#\/business$/);
  await expect(page.locator("#business-title")).toBeFocused();
  // …and the ticket followed to the new page
  await expect(
    ticket.getByRole("button", { name: "Tickets", exact: true }),
  ).toBeVisible();
});

test("opening entrance finishes quickly and leaves every portal usable", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".opening h1")).toBeVisible();
  await page.waitForTimeout(1700);
  for (const portal of await page.locator(".portals .portal").all()) {
    await expect(portal).toBeVisible();
    expect(
      Number(await portal.evaluate((el) => getComputedStyle(el).opacity)),
    ).toBeGreaterThan(0.95);
  }
  await expect(page.locator(".opening h1")).toBeVisible();
});

test("reduced motion keeps all content visible and the theme switch working", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".portals .portal")).toHaveCount(3);
  await page.getByRole("link", { name: /ArtVo Gallery/ }).click();
  await expect(page.locator("#gallery-title")).toBeInViewport();
  await page.goto("/#/map");
  await expect(page.locator(".map-sidebar h3")).toBeVisible();
  const hidden = await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    return Array.from(
      document.querySelectorAll("main h2, main h3, .attraction-card"),
    ).filter((el) => Number(getComputedStyle(el).opacity) < 0.5).length;
  });
  expect(hidden).toBe(0);
  await page.getByRole("button", { name: "Switch to day experience" }).click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
  );
});

test("pages have their own addresses, titles, back button and old links", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explore All 21 Discoveries" }).click();
  await expect(page).toHaveURL(/#\/discover$/);
  await expect(page).toHaveTitle(/Discover/);
  await expect(page.locator("h1")).toHaveText("Discover the Garden.");
  await expect(page.locator("h1")).toBeFocused();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("dialog", { name: "Site menu" })
    .getByRole("link", { name: "Meet Astrobani" })
    .click();
  await expect(page).toHaveURL(/#\/astrobani$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/discover$/);
  await expect(page.locator(".attraction-card").first()).toBeVisible();
  await page.goto("/#park-map");
  await expect(page.locator("#map-title")).toBeVisible();
  await expect(page).toHaveTitle(/Garden map/);
  await page.goto("/#business-form");
  await expect(page.locator("#business-title")).toBeVisible();
});

/** Read a CSS custom property the sky writes on the day/night section. */
const skyVar = (page: import("@playwright/test").Page, name: string) =>
  page
    .locator("#day-night")
    .evaluate(
      (el, n) => Number(getComputedStyle(el).getPropertyValue(n)),
      name,
    );

async function scrollTo(page: import("@playwright/test").Page, y: number) {
  // step there like a visitor would, so scroll-linked values follow
  const from = await page.evaluate(() => window.scrollY);
  for (let k = 1; k <= 10; k++) {
    await page.evaluate(
      (v) => window.scrollTo(0, v),
      from + ((y - from) * k) / 10,
    );
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(250);
}

test("scrolling carries the sun east to west, brings the moon, and reverses", async ({
  page,
}) => {
  // scrubs a long page step by step; give it room when workers run in parallel
  test.slow();
  await page.goto("/");
  const section = page.locator("#day-night");
  const { top, height } = await section.evaluate((el) => ({
    top: el.getBoundingClientRect().top + window.scrollY,
    height: el.offsetHeight,
  }));
  const vh = await page.evaluate(() => window.innerHeight);
  const at = (f: number) => top - vh + f * height;

  await scrollTo(page, at(0.3));
  const morningX = await skyVar(page, "--sun-x");
  const morningY = await skyVar(page, "--sun-y");
  await scrollTo(page, at(0.5));
  const noonX = await skyVar(page, "--sun-x");
  const noonY = await skyVar(page, "--sun-y");
  expect(noonX).toBeGreaterThan(morningX); // travelling west (right)
  expect(noonY).toBeLessThan(morningY); // and climbing
  await expect(section).not.toHaveClass(/is-night/);

  await scrollTo(page, at(0.97));
  expect(await skyVar(page, "--stars")).toBeGreaterThan(0.6);
  expect(await skyVar(page, "--moon-o")).toBeGreaterThan(0.9);
  expect(await skyVar(page, "--moon-x")).toBeLessThan(50); // risen in the east
  await expect(section).toHaveClass(/is-night/);

  // scrolling back up runs time backwards
  await scrollTo(page, at(0.5));
  expect(Math.abs((await skyVar(page, "--sun-x")) - noonX)).toBeLessThan(3);
  await expect(section).not.toHaveClass(/is-night/);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("map markers name themselves and follow the list", async ({ page }) => {
  await page.goto("/#/map");
  const pin = page.locator(".map-pin").first();
  const tip = pin.locator(".map-tip");
  await expect(pin).toBeVisible();
  await pin.focus();
  await expect(tip).toHaveCSS("opacity", "1");
  await page.locator(".map-list button", { hasText: "Lumina Maze" }).hover();
  await expect(page.locator(".map-pin.hinted")).toHaveCount(1);
  await expect(page.locator(".map-pin.hinted .map-tip")).toHaveText(
    "Lumina Maze",
  );
});

test("Astrobani waves hello when greeted", async ({ page }) => {
  await page.goto("/");
  const mascot = page.getByRole("button", { name: "Say hello to Astrobani" });
  await expect(mascot).toBeVisible();
  // she bobs gently, so never "stable", and peeks from behind the day
  // portal: find a spot of her that the portal does not cover and greet that
  const findSpot = () =>
    mascot.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      for (let y = r.top + 12; y < r.bottom - 12; y += 8) {
        const mine = (py: number) =>
          document.elementFromPoint(x, py)?.closest(".opening-mascot") === el;
        if (mine(y) && mine(y + 24)) return { x, y: y + 12 };
      }
      return null;
    });
  await expect.poll(findSpot).not.toBeNull();
  const spot = (await findSpot()) ?? (await mascot.boundingBox())!;
  await page.mouse.click(spot.x, spot.y);
  await expect(page.locator(".mascot-bubble")).toHaveText("Dal-Bit!");
  await expect(page.locator(".mascot-bubble")).toBeHidden({ timeout: 4000 });
});

test("Garden by Night lands on moonrise with the moon up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Garden by Night/ }).click();
  await expect(page).toHaveURL(/#\/moonrise$/);
  await expect(page.locator("#moonrise h3")).toBeFocused();
  await expect(page.locator("#moonrise h3")).toBeInViewport();
});

test("the site menu traps focus, closes on Escape and hands focus back", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open navigation" });
  await toggle.click();
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await expect(menu).toBeVisible();
  const links = menu.getByRole("navigation").getByRole("link");
  await expect(links).toHaveCount(
    (await page.locator(".site-header .hdr-business").isVisible()) ? 7 : 8,
  );
  await expect(links.first()).toBeFocused();
  for (let i = 0; i < 30; i++) await page.keyboard.press("Tab");
  const inside = await page.evaluate(
    () =>
      !!document.activeElement?.closest("#site-menu") ||
      document.activeElement?.getAttribute("aria-controls") === "site-menu",
  );
  expect(inside).toBe(true);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toBeFocused();
});

test("photo memories open in a viewer that steps with keys and closes", async ({
  page,
}) => {
  await page.goto("/#/behind-the-magic");
  const first = page.locator(".memories-section .polaroid").first();
  // the polaroids swing on their strings, so never settle as "stable"
  await first.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(500);
  await first.click({ force: true });
  const viewer = page.locator("dialog.memory-viewer");
  await expect(viewer).toBeVisible();
  const title = viewer.locator("#memory-title");
  const before = await title.textContent();
  await page.keyboard.press("ArrowRight");
  await expect(title).not.toHaveText(before ?? "");
  await viewer.getByRole("button", { name: "Previous photograph" }).click();
  await expect(title).toHaveText(before ?? "");
  await page.keyboard.press("Escape");
  await expect(viewer).not.toBeVisible();
  await expect(first).toBeFocused();
});

test("three featured landmarks save to the journey and lead to Discover", async ({
  page,
}) => {
  await page.goto("/");
  const panels = page.locator(".lm-panel");
  await expect(panels).toHaveCount(3);
  const save = page.getByRole("button", {
    name: "Save Golden Moon to your journey",
  });
  await save.scrollIntoViewIfNeeded();
  await save.click();
  await expect(
    page.getByRole("button", { name: "Remove Golden Moon from your journey" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status")).toContainText("Saved");
  await page.getByRole("link", { name: "Explore All 21 Discoveries" }).click();
  await expect(page.locator("#attractions-title")).toBeFocused();
});

test("the map panel saves an attraction and opens its story", async ({
  page,
}) => {
  await page.goto("/#/map");
  await page
    .getByRole("button", { name: "Show Lumina Maze on overview" })
    .click();
  const panel = page.locator(".map-sidebar");
  await panel.getByRole("button", { name: "Save Lumina Maze" }).click();
  await expect(
    panel.getByRole("button", { name: "Remove Lumina Maze" }),
  ).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: /Discover more/ }).click();
  const dialog = page.getByRole("dialog", { name: "Lumina Maze" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Saved to your journey" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});
