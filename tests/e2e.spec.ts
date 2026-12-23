import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";
import zlib from "zlib";

function makeCompressiblePng(width = 600, height = 600): Buffer {
  // Valid uncompressed-ish RGBA PNG (filters + raw deflate) so browser Canvas & sharp compress it dramatically
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height, 128);
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0; // filter type 0
  }
  const idat = zlib.deflateSync(raw, { level: 0 });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const t = Buffer.from(type);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const cBuf = Buffer.alloc(4);
    cBuf.writeUInt32BE(crc(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, cBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Minimal valid MP4 header bytes
const TINY_MP4 = Buffer.from("00000018667479706d703432000000006d70343269736f6d", "hex");

test.describe("AA Indonesia Full Browser E2E", () => {
  test("public pages, WhatsApp links, open registration, browser pre-compressed image/video everywhere, and delete community", async ({
    page,
    browser,
  }) => {
    const tmpDir = path.join(process.cwd(), "tests", ".tmp-e2e");
    fs.mkdirSync(tmpDir, { recursive: true });
    const imgPath = path.join(tmpDir, "IMG_0080.png");
    const vidPath = path.join(tmpDir, "clip.mp4");
    const rawPng = makeCompressiblePng(400, 400);
    fs.writeFileSync(imgPath, rawPng);
    fs.writeFileSync(vidPath, TINY_MP4);

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    try {
      // 1. Public pages: Home Page Join Zoom, Meetings Explorer Zoom + Options + Surabaya Get Zoom Link, Al-Anon WhatsApp + Zoom
      await page.goto("/en");
      const homeZoomLink = page.getByTestId("join-zoom-link").first();
      await expect(homeZoomLink).toBeVisible();
      await expect(homeZoomLink).toHaveAttribute("href", /^https:\/\/.*zoom\.us\//);
      await page.getByTestId("join-zoom-options").first().click();
      await expect(page.getByRole("link", { name: /Join in Web Browser/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /Open Directly in Zoom App/i })).toBeVisible();
      await page.getByRole("button", { name: "Close Zoom options" }).click();

      await page.goto("/en/meetings");
      await expect(page.getByTestId("join-zoom-link").first()).toBeVisible();
      await expect(page.getByText("KOI Kemang — South Jakarta")).toBeVisible();
      await expect(page.locator('img[src="/venues/koi-kemang-1.webp"]')).toBeVisible();
      await page.getByPlaceholder(/Search meetings, venues/i).fill("KOI Kemang");
      await expect(page.getByText("Kemang Saturday In-Person Meeting").first()).toBeVisible();
      await page.getByTestId("meeting-details-btn").first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Close meeting details" }).click();
      await page.getByRole("button", { name: "Reset filters" }).click();
      const shareHref = await page
        .locator('a[href^="https://wa.me/?text="]')
        .first()
        .getAttribute("href");
      expect(shareHref).toBeTruthy();
      const decodedShare = decodeURIComponent((shareHref || "").split("?text=")[1] || "");
      expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\uFFFD]/u.test(decodedShare)).toBe(false);
      if ((await page.getByTestId("get-zoom-link").count()) > 0) {
        await page.getByTestId("get-zoom-link").first().click();
        await expect(page.getByRole("link", { name: /Join Open Zoom Meeting/i })).toBeVisible();
        await page.getByRole("button", { name: "Close Zoom options" }).click();
      }

      await page.goto("/en/al-anon");
      await expect(page.locator('header img[src="/aa-logo.jpg"]')).toBeVisible();
      await expect(page.getByText("Dira (Al-Anon Jakarta)")).toBeVisible();
      await expect(page.locator('a[href="https://wa.me/6287777529975"]').first()).toBeVisible();
      await expect(page.locator('a[href="https://us06web.zoom.us/j/84076615507"]').first()).toBeVisible();
      await page.getByRole("button", { name: "Jakarta & BSD" }).click();
      await expect(page.getByText(/Jakarta Evening Zoom Meeting/i).first()).toBeVisible();
      await page.getByRole("button", { name: "Al-Anon (Jakarta & Bali)" }).click();

      // 2. Open registration (no invite code)
      const uniqueEmail = `e2e-${Date.now()}@example.com`;
      await page.goto("/community/login");
      await page.getByRole("button", { name: "Register" }).click();
      await page.getByPlaceholder("e.g. JakartaFriend").fill("E2E Family Member");
      await page.locator('input[type="email"]').fill(uniqueEmail);
      await page.locator('input[type="password"]').fill("OneDayAtATime2026!");
      await page.getByRole("button", { name: "Create Anonymous Account" }).click();

      await page.waitForURL("**/community", { timeout: 15_000 });
      await expect(page.getByText("My Scrapbook Wall")).toBeVisible();
      await expect(page.locator('header img[src="/aa-logo.jpg"]')).toBeVisible();
      await expect(page.getByText("Indonesia Fellowship")).toBeVisible();
      await expect(page.locator("header").getByText(/orkut/i)).toHaveCount(0);

      // 3. Scrapbook Wall: upload compressible image & verify browser compressed BEFORE ingestion
      await page.getByPlaceholder("Leave an encouraging scrap on this wall...").fill(
        "Me and my beautiful family."
      );
      await page.locator('input[type="file"]').first().setInputFiles(imgPath);
      await page
        .getByPlaceholder("Optional photo/video caption")
        .fill("Retno, Haghia, Ishana and Nicolas the love of my life.");
      const uploadResPromise = page.waitForResponse(
        (res) => res.url().includes("/api/community/upload") && res.request().method() === "POST"
      );
      await page.getByRole("button", { name: "Post Scrap" }).click();
      const uploadRes = await uploadResPromise;
      const uploadJson = (await uploadRes.json()) as {
        bytes: number;
        originalBytes: number;
        contentType: string;
      };
      // Verify file arrived at server ALREADY compressed below original PNG size
      expect(uploadJson.originalBytes).toBeLessThan(rawPng.length);
      expect(uploadJson.bytes).toBeLessThan(rawPng.length);

      await expect(page.getByText("Me and my beautiful family.")).toBeVisible({ timeout: 25_000 });
      await expect(
        page.getByText("Retno, Haghia, Ishana and Nicolas the love of my life.")
      ).toBeVisible();
      const uploadedImg = page.locator('img[alt="Scrap attachment"]').first();
      await expect(uploadedImg).toBeVisible();
      await expect(uploadedImg).toHaveAttribute("src", /\/api\/media\//);

      // 4. Scrapbook Wall: upload MP4 video file
      await page.getByPlaceholder("Leave an encouraging scrap on this wall...").fill(
        "Sharing a short video clip"
      );
      await page.locator('input[type="file"]').first().setInputFiles(vidPath);
      await page.getByRole("button", { name: "Post Scrap" }).click();

      await expect(page.getByText("Sharing a short video clip")).toBeVisible({ timeout: 25_000 });
      const uploadedVideo = page.locator("video").first();
      await expect(uploadedVideo).toBeVisible();
      await expect(uploadedVideo).toHaveAttribute("src", /\/api\/media\//);

      // 5. Communities: create with cover image -> post topic with image -> reply with image -> delete community
      await page.goto("/community/groups");
      await page.getByPlaceholder("Community Name (e.g. Morning Meditation)").fill("E2E Orkut Circle");
      await page.getByPlaceholder("What is this community about?").fill("Browser E2E verification");
      await page.getByTestId("community-cover-file").setInputFiles(imgPath);
      await page.getByRole("button", { name: "Create Community" }).click();

      await expect(page.getByText("E2E Orkut Circle")).toBeVisible({ timeout: 25_000 });
      await expect(page.locator('img[alt="E2E Orkut Circle cover"]').first()).toBeVisible();
      await page.getByRole("link", { name: "E2E Orkut Circle" }).click();
      await page.waitForURL("**/community/groups/**");

      await page.getByPlaceholder("Topic title").fill("Topic With Image");
      await page
        .getByPlaceholder("Share your experience, strength, and hope...")
        .fill("Uploading directly into community forum.");
      await page.getByTestId("topic-media-file").setInputFiles(imgPath);
      await page.getByRole("button", { name: "Post Topic" }).click();

      await expect(page.getByText("Topic With Image")).toBeVisible({ timeout: 25_000 });
      await expect(page.locator('img[alt="Topic With Image"]')).toBeVisible();

      // Reply with an image attachment inside the topic
      const topicCard = page.locator("article", { hasText: "Topic With Image" });
      await topicCard.getByPlaceholder("Write a reply...").fill("Reply with photo");
      await topicCard.locator('input[type="file"]').setInputFiles(imgPath);
      await topicCard.getByRole("button", { name: "Reply" }).click();
      await expect(topicCard.getByText("Reply with photo")).toBeVisible({ timeout: 25_000 });
      await expect(topicCard.locator('img[alt="Reply attachment"]')).toBeVisible();

      // Delete Community via dialog
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Delete Community" }).click();
      await page.waitForURL("**/community/groups");
      await expect(page.getByText("E2E Orkut Circle")).toHaveCount(0);

      // 6. Bookshelf: share a book with a dynamic custom literature category & cover image
      await page.goto("/community/books");
      const customType = `E2E Recovery Podcast`;
      await page.getByPlaceholder("Book title").fill("E2E Living Sober");
      await page.getByPlaceholder("Author", { exact: true }).fill("A.A. World Services");
      await page.getByLabel("Literature Category").selectOption("__custom__");
      await page
        .getByPlaceholder("New type (e.g. Psychology, Podcast, Stoicism)")
        .fill(customType);
      await page.getByPlaceholder("How has this book helped your recovery?").fill("Great daily tips.");
      await page.getByTestId("book-media-file").setInputFiles(imgPath);
      await page.getByRole("button", { name: "Add to Shared Bookshelf" }).click();
      await expect(page.getByRole("heading", { name: "E2E Living Sober" })).toBeVisible({
        timeout: 25_000,
      });
      await expect(page.locator('img[alt="E2E Living Sober"]')).toBeVisible();
      await expect(page.getByRole("button", { name: `${customType} (1)` })).toBeVisible();
      await page.getByRole("button", { name: `${customType} (1)` }).click();
      await expect(page.getByRole("heading", { name: "E2E Living Sober" })).toBeVisible();

      // 7. Media Security (401 for non-members) + Multi-File Custom Album + Member Tag Approval Gate
      const uploadedSrc = await page.locator('img[alt="E2E Living Sober"]').first().getAttribute("src");
      expect(uploadedSrc).toMatch(/^\/api\/media\//);
      const anonCtx = await browser.newContext();
      const anonMediaRes = await anonCtx.request.get(`${page.url().split("/community")[0]}${uploadedSrc}`);
      expect(anonMediaRes.status()).toBe(401);
      await anonCtx.close();

      // Upload 2 files (image + video) at once while choosing a custom album name
      await page.goto("/community/albums");
      await page
        .getByPlaceholder("Choose your own album name (e.g. Kemang Coffee Meetup)")
        .fill("E2E Custom Multi Album");
      await page.getByTestId("album-multi-file").setInputFiles([imgPath, vidPath]);
      await page.getByPlaceholder("Optional caption for uploaded items").fill("E2E Multi Caption");
      await page.getByRole("button", { name: /Create Album & Upload 2 File/i }).click();
      await expect(page.getByRole("heading", { name: "E2E Custom Multi Album" })).toBeVisible({
        timeout: 35_000,
      });
      const multiAlbumCard = page.locator("section", { hasText: "E2E Custom Multi Album" });
      await expect(multiAlbumCard.locator('img[alt="E2E Multi Caption"]')).toBeVisible();
      await expect(multiAlbumCard.locator("video")).toBeVisible();
      const privateImgSrc = await multiAlbumCard.locator("img").first().getAttribute("src");
      expect(privateImgSrc).toMatch(/^\/api\/media\//);

      // Tagged-member anonymity gate: create tagged member + bystander member
      const taggedEmail = `e2e-tagged-${Date.now()}@example.com`;
      const taggedName = `E2E Tagged ${Date.now().toString().slice(-4)}`;
      const taggedCtx = await browser.newContext();
      const taggedPage = await taggedCtx.newPage();
      await taggedPage.goto(`${page.url().split("/community")[0]}/community/login`);
      await taggedPage.getByRole("button", { name: "Register" }).click();
      await taggedPage.getByPlaceholder("e.g. JakartaFriend").fill(taggedName);
      await taggedPage.locator('input[type="email"]').fill(taggedEmail);
      await taggedPage.locator('input[type="password"]').fill("OneDayAtATime2026!");
      await taggedPage.getByRole("button", { name: "Create Anonymous Account" }).click();
      await taggedPage.waitForURL("**/community", { timeout: 15_000 });
      await taggedPage.goto(`${page.url().split("/community")[0]}/community/settings`);
      await taggedPage.locator('input[type="checkbox"]').first().uncheck();
      await taggedPage.getByRole("button", { name: "Save Privacy Settings" }).click();
      await expect(taggedPage.getByText("Saved!")).toBeVisible({ timeout: 10_000 });

      const bystanderEmail = `e2e-viewer-${Date.now()}@example.com`;
      const bystanderCtx = await browser.newContext();
      const bystanderPage = await bystanderCtx.newPage();
      await bystanderPage.goto(`${page.url().split("/community")[0]}/community/login`);
      await bystanderPage.getByRole("button", { name: "Register" }).click();
      await bystanderPage.getByPlaceholder("e.g. JakartaFriend").fill("E2E Bystander");
      await bystanderPage.locator('input[type="email"]').fill(bystanderEmail);
      await bystanderPage.locator('input[type="password"]').fill("OneDayAtATime2026!");
      await bystanderPage.getByRole("button", { name: "Create Anonymous Account" }).click();
      await bystanderPage.waitForURL("**/community", { timeout: 15_000 });

      // Uploader creates a tagged photo in a new custom album tagging taggedName
      await page.reload();
      await page.getByLabel("Album Destination").selectOption("__new__");
      await page
        .getByPlaceholder("Choose your own album name (e.g. Kemang Coffee Meetup)")
        .fill("E2E Tagged Album");
      await page.getByTestId("album-multi-file").setInputFiles(imgPath);
      await page.getByPlaceholder("Optional caption for uploaded items").fill("Tagged Consent Photo");
      await page.getByRole("button", { name: /Tag Members in Media/i }).click();
      await page.getByRole("button", { name: taggedName }).click();
      await page.getByRole("button", { name: /Create Album & Upload 1 File/i }).click();
      await expect(page.getByText("Awaiting tagged member approval — hidden from others")).toBeVisible({
        timeout: 25_000,
      });

      const taggedAlbumSection = page.locator("section", { hasText: "E2E Tagged Album" });
      const taggedImgSrc = await taggedAlbumSection.locator("img").first().getAttribute("src");
      expect(taggedImgSrc).toMatch(/^\/api\/media\//);

      // Bystander CANNOT view uploader's private un-tagged album photo OR pending tagged photo (403)
      await bystanderPage.goto(`${page.url().split("/community")[0]}/community/albums`);
      await expect(bystanderPage.getByText("E2E Multi Caption")).toHaveCount(0);
      await expect(bystanderPage.getByText("Tagged Consent Photo")).toHaveCount(0);
      const privateRes = await bystanderCtx.request.get(
        `${page.url().split("/community")[0]}${privateImgSrc}`
      );
      expect(privateRes.status()).toBe(403);
      const blockedRes = await bystanderCtx.request.get(
        `${page.url().split("/community")[0]}${taggedImgSrc}`
      );
      expect(blockedRes.status()).toBe(403);

      // Tagged user approves the tag -> bystander CAN now see it!
      await taggedPage.goto(`${page.url().split("/community")[0]}/community/albums`);
      await expect(taggedPage.getByText("Pending Photo & Video Tag Approvals")).toBeVisible({
        timeout: 15_000,
      });
      await taggedPage.getByRole("button", { name: "Approve Tag" }).first().click();
      await expect(taggedPage.getByText("Pending Photo & Video Tag Approvals")).toHaveCount(0, {
        timeout: 15_000,
      });

      await bystanderPage.reload();
      await expect(bystanderPage.getByText("Tagged Consent Photo")).toBeVisible({ timeout: 15_000 });
      const allowedRes = await bystanderCtx.request.get(
        `${page.url().split("/community")[0]}${taggedImgSrc}`
      );
      expect(allowedRes.status()).toBe(200);

      await taggedCtx.close();
      await bystanderCtx.close();

      // 8. Profile Picture: upload avatar in /community/settings and verify Edit button on /community/members/[id]
      await page.goto("/community/settings");
      await expect(page.getByText("Profile Picture")).toBeVisible();
      await page.locator('input[type="file"]').setInputFiles(imgPath);
      await expect(page.locator('img[alt="E2E Family Member avatar"]')).toBeVisible({
        timeout: 25_000,
      });
      await page.goto("/community");
      await expect(page.locator('img[alt="E2E Family Member avatar"]')).toBeVisible({
        timeout: 15_000,
      });

      const meRes = await page.request.get("/api/auth/me");
      const meJson = (await meRes.json()) as { user: { id: string } };
      await page.goto(`/community/members/${meJson.user.id}`);
      await expect(page.getByRole("link", { name: "Edit My Profile & Picture" })).toBeVisible({
        timeout: 15_000,
      });

      // 9. Community Home Zoom quick-join card
      await page.goto("/community");
      await expect(page.getByText("Next Online Zoom Meeting")).toBeVisible();
      await expect(page.getByTestId("join-zoom-link").first()).toHaveAttribute(
        "href",
        /^https:\/\/.*zoom\.us\//
      );

      // 10. Mobile (375x812 phone) & Tablet (768x1024) responsive layout, nav drawer & zero horizontal overflow
      const origin = new URL(page.url()).origin;
      const mobileCtx = await browser.newContext({
        viewport: { width: 375, height: 812 },
        hasTouch: true,
        isMobile: true,
        storageState: await page.context().storageState(),
      });
      const mobilePage = await mobileCtx.newPage();
      mobilePage.on("pageerror", (err) => pageErrors.push(err.message));

      for (const route of [
        "/en",
        "/en/meetings",
        "/en/contact",
        "/en/al-anon",
        "/community",
        "/community/albums",
        "/community/books",
        "/community/groups",
      ]) {
        await mobilePage.goto(`${origin}${route}`);
        const noOverflow = await mobilePage.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1
        );
        expect(noOverflow, `Horizontal overflow on mobile for ${route}`).toBe(true);
      }

      // Test mobile hamburger drawer & mobile Zoom modal on /en
      await mobilePage.goto(`${origin}/en`);
      await mobilePage.getByRole("button", { name: "Open navigation menu" }).click();
      await expect(
        mobilePage.locator("header").getByRole("link", { name: "Meetings" }).last()
      ).toBeVisible();
      await mobilePage.getByRole("button", { name: "Close navigation menu" }).click();
      await mobilePage.getByTestId("join-zoom-options").first().click();
      await expect(mobilePage.getByRole("link", { name: /Join in Web Browser/i })).toBeVisible();
      await mobilePage.getByRole("button", { name: "Close Zoom options" }).click();

      // Test Tablet (768x1024) zero overflow
      await mobilePage.setViewportSize({ width: 768, height: 1024 });
      await mobilePage.goto(`${origin}/en/meetings`);
      const tabletNoOverflow = await mobilePage.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1
      );
      expect(tabletNoOverflow, "Horizontal overflow on tablet for /en/meetings").toBe(true);
      await mobileCtx.close();

      expect(pageErrors).toEqual([]);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
