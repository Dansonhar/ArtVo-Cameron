import { expect, test } from "@playwright/test";

test("celestial movement is continuous and repeated requests settle on the latest choice", async ({
  page,
}) => {
  await page.goto("/");
  const sky = page.locator(".celestial-environment");
  await expect(sky).toHaveAttribute("data-phase", "night");
  const moon = page.locator(".celestial-moon");
  const x = () =>
    moon.evaluate((el) => Number(el.getAttribute("transform")?.split(",")[4]));
  const start = await x();
  await page.getByRole("button", { name: "Switch to day experience" }).click();
  await expect(sky).toHaveAttribute("data-phase", "sunrise");
  await expect.poll(x).toBeGreaterThan(start + 5);
  await page
    .getByRole("button", { name: "Switch to night experience" })
    .click();
  await expect(sky).toHaveAttribute("data-phase", "night", { timeout: 8000 });
  await expect(moon).toHaveCSS("opacity", "1");
  await expect(page.locator(".celestial-sun")).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.getByRole("button", { name: "Switch to day experience" }).click();
  await expect(sky).toHaveAttribute("data-phase", "day");
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("reduced motion keeps portals and all routed commercial flows available", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".portals .portal")).toHaveCount(3);
  await page.getByRole("button", { name: "Switch to day experience" }).click();
  await expect(page.locator(".celestial-environment")).toHaveAttribute(
    "data-phase",
    "day",
  );
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.locator(".portal-night").click();
  await expect(page.locator(".moonlight-site")).toHaveAttribute(
    "data-theme",
    "night",
  );
  await page.goto("/#/business");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/#/map");
  await expect(page.locator(".map-pin")).toHaveCount(21);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
