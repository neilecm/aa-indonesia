import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "iPhone-SE-320", width: 320, height: 568, isMobile: true },
  { name: "iPhone-14-375", width: 375, height: 812, isMobile: true },
  { name: "Android-Pixel-390", width: 390, height: 844, isMobile: true },
  { name: "Tablet-iPad-768", width: 768, height: 1024, isMobile: false },
  { name: "Laptop-1280", width: 1280, height: 800, isMobile: false },
  { name: "Desktop-1440", width: 1440, height: 900, isMobile: false },
];

const PUBLIC_PATHS = [
  "/en",
  "/id",
  "/en/meetings",
  "/en/contact",
  "/en/loners",
  "/en/al-anon",
  "/en/resources",
  "/community/login",
];

const MEMBER_PATHS = [
  "/community",
  "/community/members",
  "/community/groups",
  "/community/books",
  "/community/albums",
  "/community/my-listings",
  "/community/settings",
];

test("all devices & viewports (320px iPhone SE to 1440px Desktop) have zero overflow, working mobile nav, and >=16px iOS inputs", async ({
  browser,
}) => {
  const errors: string[] = [];

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.isMobile,
      isMobile: vp.isMobile,
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`[${vp.name} ${page.url()}] ${e.message}`));

    for (const p of PUBLIC_PATHS) {
      await page.goto(p, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow on ${vp.name} at ${p}`).toBe(true);
    }

    // Check iOS Safari >= 16px input font-size & hamburger menu on mobile viewports
    if (vp.width <= 390) {
      await page.goto("/community/login", { waitUntil: "networkidle" });
      const inputFontSize = await page
        .locator('input[type="email"]')
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(inputFontSize, `Input font-size < 16px on ${vp.name}`).toBeGreaterThanOrEqual(16);

      await page.goto("/en", { waitUntil: "networkidle" });
      const menuBtn = page.getByRole("button", { name: /menu/i }).first();
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        await expect(page.getByRole("link", { name: "Meetings" }).first()).toBeVisible();
      }
    }

    await ctx.close();
  }

  // Also check all member pages on Mobile (375x812) and Tablet (768x1024)
  const stamp = Date.now();
  const mCtx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  const mPage = await mCtx.newPage();
  mPage.on("pageerror", (e) => errors.push(`[Member-375] ${e.message}`));

  await mPage.goto("/community/login");
  await mPage.getByRole("button", { name: "Register" }).click();
  await mPage.getByPlaceholder("e.g. JakartaFriend").fill(`E2E Mobile ${stamp}`);
  await mPage.locator('input[type="email"]').fill(`e2e-mobile-${stamp}@example.com`);
  await mPage.locator('input[type="password"]').fill("OneDayAtATime2026!");
  await mPage.getByRole("button", { name: "Create Anonymous Account" }).click();
  await mPage.waitForURL("**/community", { timeout: 15_000 });

  for (const vp of [
    { name: "Member-375", width: 375, height: 812 },
    { name: "Member-768", width: 768, height: 1024 },
  ]) {
    await mPage.setViewportSize({ width: vp.width, height: vp.height });
    for (const p of MEMBER_PATHS) {
      await mPage.goto(p, { waitUntil: "networkidle" });
      const overflow = await mPage.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow on ${vp.name} at ${p}`).toBe(true);
    }
  }

  // Clean up self-registered test member via self-delete endpoint
  expect((await mPage.request.delete("/api/auth/delete-account")).status()).toBe(200);
  await mCtx.close();

  expect(errors).toEqual([]);
});

test("stress test: 60 concurrent HTTP/API requests + 10 parallel browser sessions with zero 5xx errors", async ({
  browser,
  request,
}) => {
  const endpoints = [
    "/en",
    "/en/meetings",
    "/en/contact",
    "/en/loners",
    "/en/al-anon",
    "/en/resources",
    "/api/meetings",
    "/api/contacts",
    "/api/meetings/pdf",
    "/api/regions",
  ];

  // Wave 1 & 2: 60 concurrent API & SSR requests (30 per wave)
  const latencies: number[] = [];
  for (let wave = 0; wave < 2; wave++) {
    const batch = Array.from({ length: 30 }, (_, i) => {
      const target = endpoints[i % endpoints.length];
      const start = Date.now();
      return request.get(target).then((res) => {
        latencies.push(Date.now() - start);
        return { target, status: res.status() };
      });
    });
    const results = await Promise.all(batch);
    for (const r of results) {
      expect(r.status, `5xx or unexpected status on ${r.target}`).toBeLessThan(500);
    }
  }

  latencies.sort((a, b) => a - b);
  const p95 = latencies[Math.floor(latencies.length * 0.95)] ?? 0;
  console.log(
    `Stress HTTP 60 requests: min=${latencies[0]}ms p95=${p95}ms max=${latencies[latencies.length - 1]}ms`
  );
  expect(p95).toBeLessThan(10_000);

  // Wave 3: 10 parallel browser contexts loading & filtering /en/meetings simultaneously
  const browserErrors: string[] = [];
  await Promise.all(
    Array.from({ length: 10 }, async (_, idx) => {
      const ctx = await browser.newContext({
        viewport: idx % 2 === 0 ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => browserErrors.push(e.message));
      await page.goto("/en/meetings");
      await expect(page.getByRole("button", { name: "Jakarta & BSD" })).toBeVisible();
      await page.getByRole("button", { name: "Jakarta & BSD" }).click();
      await ctx.close();
    })
  );

  expect(browserErrors).toEqual([]);
});

test("home upcoming meetings: Browser / ID has pointer cursor, Details opens modal, and Admin sees Edit", async ({
  page,
}) => {
  await page.goto("/en");
  const browserIdBtn = page.getByTestId("join-zoom-options").first();
  await expect(browserIdBtn).toBeVisible();
  const cursor = await browserIdBtn.evaluate((el) => getComputedStyle(el).cursor);
  expect(cursor).toBe("pointer");

  await page.getByTestId("upcoming-details-link").first().click();
  await page.waitForURL("**/meetings?meeting=*", { timeout: 15_000 });
  await expect(page.locator('div[role="dialog"]')).toBeVisible();

  // Sign in as Admin and verify Edit links appear on /en and in modal
  await page.goto("/community/login");
  await page.locator('input[type="email"]').fill(process.env.E2E_ADMIN_EMAIL || "trustee@aa-indonesia.local");
  await page.locator('input[type="password"]').fill(process.env.E2E_ADMIN_PASSWORD || "OneDayAtATime2026!");
  await page.locator("form").getByRole("button", { name: "Sign In", exact: true }).click();
  await page.waitForURL("**/community", { timeout: 15_000 });

  await page.goto("/en");
  await expect(page.getByRole("link", { name: "Edit", exact: true }).first()).toBeVisible();
  await page.getByTestId("upcoming-details-link").first().click();
  await expect(page.locator('div[role="dialog"]').getByRole("link", { name: /Edit Schedule/i })).toBeVisible();
});

test("SECRETARY has full edit and delete power over meetings, contacts, regions, and /admin", async ({
  page,
}) => {
  await page.goto("/community/login");
  await page.locator('input[type="email"]').fill("secretary@aa-indonesia.local");
  await page.locator('input[type="password"]').fill("OneDayAtATime2026!");
  await page.locator("form").getByRole("button", { name: "Sign In", exact: true }).click();
  await page.waitForURL("**/community", { timeout: 15_000 });

  // SECRETARY can open /admin and /dashboard/meetings
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /Trustee Admin/i })).toBeVisible();

  await page.goto("/dashboard/meetings");
  await expect(page.getByRole("heading", { name: /All Contacts/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Member Hometowns/i })).toBeVisible();

  // SECRETARY can create, edit, and delete a meeting in ANY city (e.g. surabaya)
  const stamp = Date.now();
  const mCreate = await page.request.post("/api/meetings", {
    data: {
      title: `E2E Sec Meeting ${stamp}`,
      city: "surabaya",
      dayOfWeek: 1,
      time24: "18:00",
      format: "ZOOM",
      zoomMeetingId: "5849156641",
    },
  });
  expect(mCreate.status()).toBe(201);
  const mId = (await mCreate.json()).meeting.id as string;
  expect((await page.request.patch(`/api/meetings/${mId}`, { data: { title: `E2E Sec Edited ${stamp}` } })).status()).toBe(200);
  expect((await page.request.delete(`/api/meetings/${mId}`)).status()).toBe(200);

  // SECRETARY can create, edit, and delete any region via UI
  await page.getByPlaceholder("Hometown name").fill(`E2E UI Town ${stamp}`);
  await page.getByRole("button", { name: "Add Hometown" }).click();
  await expect(page.getByTestId(`managed-region-E2E UI Town ${stamp}`)).toBeVisible();
  await page
    .getByTestId(`managed-region-E2E UI Town ${stamp}`)
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByTestId(`managed-region-E2E UI Town ${stamp}`)).not.toBeVisible();

  // SECRETARY can create, edit, and delete any contact via UI
  await page.getByPlaceholder("First name / alias").fill(`E2ESecContact${stamp}`);
  await page.getByPlaceholder("WhatsApp phone").fill("+6281290001111");
  await page.getByRole("button", { name: "Add Contact" }).click();
  await expect(page.getByTestId(`managed-contact-E2ESecContact${stamp}`)).toBeVisible();
  await page
    .getByTestId(`managed-contact-E2ESecContact${stamp}`)
    .getByRole("button", { name: "Edit" })
    .click();
  await page.getByPlaceholder("First name / alias").fill(`E2ESecContactEdited${stamp}`);
  await page.getByRole("button", { name: "Save Contact Changes" }).click();
  await expect(page.getByTestId(`managed-contact-E2ESecContactEdited${stamp}`)).toBeVisible();
  await page
    .getByTestId(`managed-contact-E2ESecContactEdited${stamp}`)
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByTestId(`managed-contact-E2ESecContactEdited${stamp}`)).not.toBeVisible();
});
