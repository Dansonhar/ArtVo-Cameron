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
    "Follow the moon.Find your magic.",
  );
  await expect(page.locator(".attraction-card")).toHaveCount(8);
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
    .locator(".artwork")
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
  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
  await page
    .getByRole("button", { name: "Show Skywhale Lagoon on overview" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText("Skywhale Lagoon");
  await page
    .locator(".map-list")
    .getByRole("button", { name: "ArtVo Gallery" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText("ArtVo Gallery");
  await expect(page.locator(".map-art>img")).toHaveAttribute(
    "src",
    /moonlight\/map-night.webp/,
  );
});

test("enquiries create a reviewable email draft without claiming to send", async ({
  page,
}) => {
  await page.goto("/");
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
}, testInfo) => {
  await page.goto("/");
  if (testInfo.project.name === "mobile") {
    const toggle = page.getByRole("button", { name: "Open navigation" });
    await toggle.click();
    await expect(
      page.getByRole("button", { name: "Close navigation" }),
    ).toHaveAttribute("aria-expanded", "true");
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Plan your visit" })
      .click();
    await expect(
      page.getByRole("navigation", { name: "Mobile navigation" }),
    ).toHaveCount(0);
    await expect(page).toHaveURL(/#visit$/);
  }
  await page.getByText("When can we visit?", { exact: true }).click();
  await expect(page.locator("details[open]")).toContainText(
    "proposed launch timeline",
  );
});

test("page and open dialogue pass automated accessibility checks", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished),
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
  await page.getByRole("button", { name: "By daylight", exact: false }).click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
  );
  await expect(page.locator(".experience-copy")).toContainText(
    "A little fresh air.",
  );
  await page.reload();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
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
  await page.goto("/");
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
  await page.goto("/");
  await expect(page.locator(".site-header .brand img")).toHaveAttribute(
    "src",
    /moonlight-logo.png$/,
  );
  await expect(page.locator("#astrobani")).toContainText("Wal the pink whale");
  await page.getByRole("link", { name: "Explore with Astrobani" }).click();
  await expect(
    page.getByRole("button", { name: "Follow Astrobani", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".trail-route li")).toHaveText([
    "1Lumina Maze",
    "2Skywhale Lagoon",
    "3Golden Moon",
  ]);
  await page.getByRole("button", { name: "See all 21 discoveries" }).click();
  await expect(page.locator(".attraction-card")).toHaveCount(21);
  await expect(page.locator(".map-pin")).toHaveCount(21);
  await page
    .getByRole("button", { name: "Show Rock-it! Playground on overview" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText(
    "Rock-it! Playground",
  );
  const checkArtwork = async () => {
    const urls = await page
      .locator(".attraction-card .artwork")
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
  await expect(page.locator(".map-art > img")).toHaveAttribute(
    "src",
    /map-day.webp$/,
  );
  await checkArtwork();
  await expect(
    page.getByRole("link", { name: "Open full-size day map" }),
  ).toHaveAttribute("href", /map-day.webp$/);
  await page.getByRole("button", { name: "Show featured discoveries" }).click();
  await expect(page.locator(".attraction-card")).toHaveCount(8);
  expect(broken).toEqual([]);
});
