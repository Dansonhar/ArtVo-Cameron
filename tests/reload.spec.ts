import { expect, test } from "@playwright/test";

test("home refresh returns to the entrance and retains the chosen theme", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".portal-day").click();
  await expect(page).toHaveURL(/#\/day-night$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await page.reload();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator("#hero-title")).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "day",
  );
  // Also cover native restoration when no section anchor was set.
  await page.evaluate(() => window.scrollTo(0, 1000));
  await page.reload();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test("fresh section links and dedicated page refreshes retain their destinations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/day-night");
  await expect(page.locator("#day-night")).toBeInViewport();
  await page.goto("/#/business");
  await page.reload();
  await expect(page).toHaveURL(/#\/business$/);
  await expect(page.locator("#business-title")).toBeVisible();
});
