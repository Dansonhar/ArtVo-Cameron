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
    "Big thrills.Cool mountainair.",
  );
  await expect(page.locator(".attraction-card")).toHaveCount(6);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((image) => {
        image.loading = "eager";
        return image.decode();
      }),
    );
  });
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
  await page
    .getByRole("button", { name: "Nature & discovery", exact: true })
    .click();
  await expect(page.locator(".attraction-card")).toHaveCount(1);
  await expect(page.locator(".attraction-card")).toContainText("Mini Zoo");
  await page.getByRole("button", { name: "Family play", exact: true }).click();
  await expect(page.locator(".attraction-card")).toHaveCount(2);
  await page
    .getByRole("button", { name: "All experiences", exact: true })
    .click();
  await expect(page.locator(".attraction-card")).toHaveCount(6);
});

test("details support keyboard closing and saved experiences persist", async ({
  page,
}) => {
  await page.goto("/");
  const discover = page.getByRole("button", {
    name: "Discover 100m Extreme Slide",
    exact: true,
  });
  await discover.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("100m Extreme Slide");
  await dialog.getByRole("button", { name: "Add to my adventure" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(discover).toBeFocused();
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Remove 100m Extreme Slide",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("adventure styles change the suggested trail and can be saved", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Play together", exact: true })
    .click();
  await expect(page.locator(".trail-route")).toContainText(
    "Their best day. Yours too.",
  );
  await expect(page.locator(".trail-route li")).toHaveText([
    "1Children’s Playground",
    "2Mega Trampoline",
    "3Mini Zoo",
  ]);
  await page
    .getByRole("button", { name: "Save this trail", exact: true })
    .click();
  await expect(page.locator(".saved-summary")).toContainText("3 experiences");
  await page.reload();
  await expect(page.locator(".saved-summary")).toContainText("3 experiences");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator(".saved-summary")).toHaveCount(0);
});

test("park overview works through markers and the accessible attraction list", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Show Hot-Air Balloon on overview" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText("Hot-Air Balloon");
  await page
    .locator(".map-list")
    .getByRole("button", { name: "Mini Zoo" })
    .click();
  await expect(page.locator(".map-sidebar h3")).toHaveText("Mini Zoo");
  await page.getByRole("button", { name: "View original labels" }).click();
  await expect(page.locator(".map-art>img")).toHaveAttribute(
    "src",
    /park-overview.webp/,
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
    .getByLabel("What are you dreaming of?")
    .selectOption("Family or group visit");
  await dialog
    .getByLabel("Anything you’d like to ask?")
    .fill("Please share the opening date and family ticket details.");
  await dialog.getByRole("button", { name: "Prepare my enquiry" }).click();
  await expect(dialog.locator("pre")).toContainText("Alex Adventurer");
  await expect(dialog.locator("pre")).toContainText("Family or group visit");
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
  await page.getByText("Is the park open yet?", { exact: true }).click();
  await expect(page.locator("details[open]")).toContainText(
    "not been confirmed",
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
