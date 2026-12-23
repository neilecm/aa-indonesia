import { expect, test } from "@playwright/test";
import fs from "fs";
import os from "os";
import path from "path";

// Minimal 1x1 PNG buffer for venue photo upload test
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

async function register(
  page: import("@playwright/test").Page,
  email: string,
  name: string,
  location?: { area: string; coords: string }
) {
  await page.goto("/community/login");
  await page.getByRole("button", { name: "Register" }).click();
  await page.getByPlaceholder("e.g. JakartaFriend").fill(name);
  if (location) {
    await page.getByLabel("Your Area / City").fill(location.area);
    await page.getByLabel("Search address or paste Google Maps URL").fill(location.coords);
    await page.getByTestId("find-on-map-btn").click();
    await expect(page.getByLabel("Latitude")).not.toHaveValue("");
  }
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill("OneDayAtATime2026!");
  await page.getByRole("button", { name: "Create Anonymous Account" }).click();
  await page.waitForURL("**/community", { timeout: 15_000 });
}

test("full E2E: hometown, hybrid+photo+map meeting, Al-Anon, Loners, editing, privacy, 409/403, 3-report auto-hide, admin restore+verify", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const stamp = Date.now();
  const town = `E2E Town ${stamp}`;
  const slug = `e2e-town-${stamp}`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aa-e2e-"));
  const pngPath = path.join(tmpDir, "venue.png");
  fs.writeFileSync(pngPath, TINY_PNG);

  try {
    // 1. Register Owner with Google Maps location & verify Closest Meetings to You on /community
    await register(page, `e2e-owner-${stamp}@example.com`, "E2E Owner", {
      area: "Kemang, Jakarta",
      coords: "-6.2607, 106.8142",
    });
    await page.goto("/community");
    if (errors.length > 0) {
      console.log("PAGEERRORS:", errors);
    }
    await expect(page.getByTestId("closest-meetings-card")).toBeVisible();
    await expect(page.getByTestId("closest-meetings-card")).toContainText("Near Kemang, Jakarta");
    await page.goto("/community/my-listings");

    await page.setViewportSize({ width: 375, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.setViewportSize({ width: 768, height: 1024 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.getByRole("button", { name: "ID", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Daftar Saya" })).toBeVisible();
    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.getByRole("heading", { name: "My Listings" })).toBeVisible();

    // 2. Add hometown
    await page.getByLabel("Hometown name").fill(town);
    await page.getByTestId("add-region").click();
    await expect(page.getByTestId("listing-msg")).toContainText("is available");

    // 3. Verify full location & access fields are visible even for ZOOM, test interactive MapPinPicker, then create HYBRID meeting
    await expect(page.getByLabel("Access type")).toBeVisible();
    await expect(page.getByLabel("Venue", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Address", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Entry notes")).toBeVisible();
    await expect(page.getByLabel("Contact note")).toBeVisible();

    await page.getByLabel("Meeting name").fill(`E2E Hybrid ${stamp}`);
    await page.getByLabel("Hometown", { exact: true }).selectOption(slug);
    await page.getByLabel("Format").selectOption("HYBRID");
    await page.getByLabel("Access type").selectOption("OPEN");
    await page.getByLabel("Day").selectOption("3");
    await page.getByLabel("Time").fill("19:30");
    await page.getByLabel("Venue", { exact: true }).fill("E2E Coffee House");
    await page.getByLabel("Address", { exact: true }).fill("Jl. Kemang Raya No. 99");
    await page.getByLabel("Entry notes").fill("2nd floor room");
    await page.getByLabel("Contact note").fill("Ask staff for AA");

    // Toggle map picker (renders Google Maps if key configured, or graceful fallback)
    await page.getByTestId("toggle-map-picker").first().click();

    // Verify Google Maps URL / coordinate lookup sets exact pin
    await page.getByLabel("Search address or paste Google Maps URL").first().fill("https://maps.google.com/?q=-6.2607,106.8142");
    await page.getByTestId("find-on-map-btn").first().click();
    await expect(page.getByLabel("Latitude").first()).toHaveValue(/^-6\.2607/);
    await expect(page.getByLabel("Longitude").first()).toHaveValue(/^106\.8142/);

    await page.getByLabel("Zoom ID").fill("5849156641");
    await page.getByLabel("Zoom passcode").fill("120120");
    await page.locator('input[type="file"]').setInputFiles(pngPath);
    await page.getByTestId("add-meeting").click();
    await expect(page.getByTestId("listing-msg")).toContainText("Meeting published");
    await expect(page.getByTestId("my-meetings")).toContainText(`E2E Hybrid ${stamp}`);

    // 4. Duplicate meeting check (409)
    const dupMeeting = await page.request.post("/api/meetings", {
      data: {
        title: `E2E Hybrid ${stamp}`,
        city: slug,
        dayOfWeek: 3,
        time24: "19:30",
        format: "HYBRID",
        venueName: "E2E Coffee House",
        zoomMeetingId: "5849156641",
      },
    });
    expect(dupMeeting.status()).toBe(409);

    // 5. Edit meeting inline & confirm still active
    await page.getByTestId("edit-meeting").first().click();
    await page.getByLabel("Meeting name").fill(`E2E Hybrid Edited ${stamp}`);
    await page.getByTestId("add-meeting").click();
    await expect(page.getByTestId("listing-msg")).toContainText("Meeting updated");
    await expect(page.getByTestId("my-meetings")).toContainText(`E2E Hybrid Edited ${stamp}`);
    await page.getByTestId("confirm-meeting").first().click();
    await expect(page.getByTestId("listing-msg")).toContainText("Confirmed still active");

    // 6. Create an Al-Anon meeting
    await page.getByLabel("Meeting name").fill(`E2E Al-Anon ${stamp}`);
    await page.getByLabel("Hometown", { exact: true }).selectOption("jakarta-alanon");
    await page.getByLabel("Format").selectOption("ZOOM");
    await page.getByLabel("Zoom ID").fill("5849156641");
    await page.getByTestId("add-meeting").click();
    await expect(page.getByTestId("listing-msg")).toContainText("Meeting published");

    // 7. Create a Loner contact with all fields including locationName + Google Maps pin
    await page.getByLabel("First name").fill(`E2ELoner${stamp}`);
    await page.getByLabel("Contact type").selectOption("loners");
    await page.getByLabel("Phone", { exact: true }).fill("+6281234567890");
    await page.getByLabel("Email", { exact: true }).fill(`loner${stamp}@example.com`);
    await page.getByLabel("Audience").selectOption("WOMEN");
    await page.getByLabel("Languages").fill("English, Bahasa Indonesia, Spanish");
    await page.getByLabel("Country").selectOption("AU");
    await page.getByLabel("Notes", { exact: true }).fill("Available evenings");
    await page.getByLabel("Contact location").fill(`E2E Sumbawa ${stamp}`);
    await page.getByLabel("Search address or paste Google Maps URL").last().fill("-8.4932, 117.4202");
    await page.getByTestId("find-on-map-btn").last().click();
    await page.getByLabel("Show phone to public visitors").uncheck();
    await page.getByTestId("add-contact").click();
    await expect(page.getByTestId("listing-msg")).toContainText("Contact published");

    // 8. Duplicate contact check (409)
    const dupContact = await page.request.post("/api/contacts", {
      data: { firstName: "Dup", region: "loners", phone: "+6281234567890" },
    });
    expect(dupContact.status()).toBe(409);

    // 9. Edit contact inline: make phone public, hide email from public, update notes, confirm active
    await page.getByTestId("edit-contact").first().click();
    await page.getByLabel("Notes", { exact: true }).fill("Updated evening hours");
    await page.getByLabel("Show phone to public visitors").check();
    await page.getByLabel("Show email to public visitors").uncheck();
    await page.getByTestId("add-contact").click();
    await expect(page.getByTestId("listing-msg")).toContainText("Contact updated");
    await expect(page.getByTestId("my-contacts")).toContainText("Phone: Public • Email: Members only");
    await page.getByTestId("confirm-contact").first().click();
    await expect(page.getByTestId("listing-msg")).toContainText("Confirmed still active");

    // 10. Create an Al-Anon contact
    await page.getByLabel("First name").fill(`E2EAlAnon${stamp}`);
    await page.getByLabel("Contact type").selectOption("al-anon");
    await page.getByLabel("Phone", { exact: true }).fill("+6281299988877");
    await page.getByTestId("add-contact").click();
    await expect(page.getByTestId("listing-msg")).toContainText("Contact published");

    // 11. Public visitor checks: /en/meetings, photo 200 OK, Google Maps link, PDF, /en/loners, /en/contact, /en/al-anon
    const pub = await browser.newContext();
    const pubPage = await pub.newPage();
    await pubPage.goto("/en/meetings");
    await expect(pubPage.getByRole("button", { name: town })).toBeVisible();
    await pubPage.getByRole("button", { name: town }).click();
    await pubPage.getByTestId("meeting-details-btn").first().click();
    await expect(pubPage.getByText("E2E Coffee House").first()).toBeVisible();
    await expect(pubPage.getByText("Jl. Kemang Raya No. 99", { exact: true })).toBeVisible();
    await expect(
      pubPage.locator('div[role="dialog"]').getByRole("link", { name: /Open in Google Maps/i })
    ).toHaveAttribute("href", "https://maps.google.com/?q=-6.2607,106.8142");
    const meetingPhotoSrc = await pubPage.locator('div[role="dialog"] img').getAttribute("src");
    expect(meetingPhotoSrc).toMatch(/^\/api\/media\//);
    expect((await pub.request.get(meetingPhotoSrc!)).status()).toBe(200);
    await expect(pubPage.getByText("Confirmed:")).toBeVisible();
    await pubPage.getByRole("button", { name: "Close meeting details" }).click();

    const pdfRes = await pub.request.get("/api/meetings/pdf");
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");

    await pubPage.goto("/en/loners");
    await expect(pubPage.getByText(`E2ELoner${stamp}`)).toBeVisible();
    await expect(pubPage.getByTestId("flag-AU").first()).toBeVisible();
    await expect(pubPage.getByText("Spanish").first()).toBeVisible();
    await expect(pubPage.getByText(`E2E Sumbawa ${stamp}`).first()).toBeVisible();
    await expect(
      pubPage.locator('a[href="https://maps.google.com/?q=-8.4932,117.4202"]').first()
    ).toBeVisible();
    await expect(pubPage.getByText("Updated evening hours").first()).toBeVisible();
    await pubPage.goto("/en/contact");
    await expect(pubPage.getByText(`E2ELoner${stamp}`)).toBeVisible();
    await expect(pubPage.getByText("Email: Members only").first()).toBeVisible();

    // Submit a public ContactInquiry to verify encrypted storage -> Admin inbox decryption
    const inqRes = await pub.request.post("/api/contact", {
      data: {
        name: `E2E Newcomer ${stamp}`,
        email: `newcomer-${stamp}@example.com`,
        region: "jakarta",
        message: `E2E Help finding meeting ${stamp}`,
      },
    });
    expect(inqRes.status()).toBe(201);

    await pubPage.goto("/en/al-anon");
    await expect(pubPage.getByText(`E2EAlAnon${stamp}`)).toBeVisible();
    await expect(pubPage.getByText(`E2E Al-Anon ${stamp}`).first()).toBeVisible();

    // 12. Non-owner isolation (403 on meeting & contact) + 3-report auto-hide
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await register(otherPage, `e2e-other-${stamp}@example.com`, "E2E Other");
    const mList = await (await otherPage.request.get("/api/meetings?city=" + slug)).json();
    const meetingId = mList.meetings[0].id as string;
    const cList = await (await otherPage.request.get("/api/contacts")).json();
    const lonerContact = cList.contacts.find((x: { firstName: string }) => x.firstName === `E2ELoner${stamp}`);
    expect(lonerContact).toBeTruthy();

    expect((await otherPage.request.delete(`/api/meetings/${meetingId}`)).status()).toBe(403);
    expect(
      (await otherPage.request.patch(`/api/meetings/${meetingId}`, { data: { title: "hijack" } })).status()
    ).toBe(403);
    expect((await otherPage.request.delete(`/api/contacts/${lonerContact.id}`)).status()).toBe(403);

    // Report 1 (public guest via UI)
    await pubPage.goto("/en/meetings");
    await pubPage.getByRole("button", { name: town }).click();
    await pubPage.getByTestId("meeting-details-btn").first().click();
    await pubPage.getByRole("button", { name: "Report issue" }).click();
    await pubPage.getByPlaceholder("Reason (e.g. closed or wrong link)").fill("E2E report 1");
    await pubPage.getByRole("button", { name: "Send" }).click();
    await expect(pubPage.getByTestId("report-status")).toContainText("Report sent");

    // Report 2 (User B)
    const r2 = await otherPage.request.post("/api/listings/report", {
      data: { targetType: "MEETING", targetId: meetingId, reason: "E2E report 2" },
    });
    expect(r2.status()).toBe(201);

    // Report 3 (User C -> triggers autoHidden: true)
    const third = await browser.newContext();
    const thirdPage = await third.newPage();
    await register(thirdPage, `e2e-third-${stamp}@example.com`, "E2E Third");
    const r3 = await thirdPage.request.post("/api/listings/report", {
      data: { targetType: "MEETING", targetId: meetingId, reason: "E2E report 3" },
    });
    expect((await r3.json()).autoHidden).toBe(true);
    await third.close();
    await other.close();

    // Verify hidden from public /en/meetings & flagged in Owner's My Listings
    await pubPage.goto("/en/meetings");
    await expect(pubPage.getByRole("button", { name: town })).not.toBeVisible();
    await page.reload();
    await expect(page.getByTestId("my-meetings")).toContainText("Hidden for review");

    // 13. Admin restores & verifies the meeting in /admin
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await adminPage.goto("/community/login");
    await adminPage.locator('input[type="email"]').fill(process.env.E2E_ADMIN_EMAIL || "trustee@aa-indonesia.local");
    await adminPage.locator('input[type="password"]').fill(process.env.E2E_ADMIN_PASSWORD || "OneDayAtATime2026!");
    await adminPage.locator("form").getByRole("button", { name: "Sign In", exact: true }).click();
    await adminPage.waitForURL("**/community", { timeout: 15_000 });
    // Verify non-admin cannot access /api/admin/settings/google-maps
    const nonAdminSettings = await page.request.get("/api/admin/settings/google-maps");
    expect(nonAdminSettings.status()).toBe(403);

    await adminPage.goto("/admin");
    await adminPage.getByTestId("admin-menu-btn").click();
    await adminPage.getByTestId("admin-api-keys-link").click();
    await adminPage.waitForURL("**/admin/api-keys", { timeout: 10_000 });
    await expect(adminPage.getByTestId("admin-api-keys")).toBeVisible({ timeout: 10_000 });
    await expect(adminPage.getByTestId("maps-status-badge")).toBeVisible();
    await expect(adminPage.getByLabel("Google Maps API Key")).toBeVisible();
    const hadDbKey = await adminPage.getByTestId("clear-GOOGLE_MAPS_API_KEY").isVisible().catch(() => false);
    if (!hadDbKey) {
      await adminPage.getByLabel("Google Maps API Key").fill("AIzaSyE2ETestKey1234567890");
      await adminPage.getByTestId("save-GOOGLE_MAPS_API_KEY").click();
      await expect(adminPage.getByTestId("api-key-msg")).toContainText("encrypted and saved");
      await expect(adminPage.getByTestId("maps-status-badge")).toContainText("Active (Google Maps)");
      await adminPage.getByTestId("clear-GOOGLE_MAPS_API_KEY").click();
      await adminPage.getByTestId("confirm-clear-GOOGLE_MAPS_API_KEY").click();
      await expect(adminPage.getByTestId("api-key-msg")).toContainText("removed from database");
    }
    await adminPage.goto("/admin");

    await expect(adminPage.getByText(`E2E Hybrid Edited ${stamp}`)).toBeVisible({ timeout: 10_000 });
    await adminPage
      .locator("div", { hasText: `E2E Hybrid Edited ${stamp}` })
      .getByRole("button", { name: "Restore" })
      .first()
      .click();
    await expect(adminPage.getByText(`[HIDDEN MEETING] E2E Hybrid Edited ${stamp}`)).not.toBeVisible();
    await expect(adminPage.getByText(`E2E Help finding meeting ${stamp}`)).toBeVisible();
    await adminPage
      .locator("div", { hasText: `E2E Help finding meeting ${stamp}` })
      .getByRole("button", { name: "Archive" })
      .first()
      .click();
    await expect(adminPage.getByText(`E2E Help finding meeting ${stamp}`)).not.toBeVisible();
    await adminCtx.request.patch("/api/admin/listings", {
      data: { targetType: "MEETING", targetId: meetingId, action: "VERIFY" },
    });
    await adminCtx.close();

    // Verify restored & Verified badge appears publicly
    await pubPage.goto("/en/meetings");
    await expect(pubPage.getByRole("button", { name: town })).toBeVisible();
    await pubPage.getByRole("button", { name: town }).click();
    await pubPage.getByTestId("meeting-details-btn").first().click();
    await expect(pubPage.locator('div[role="dialog"]').getByText("Verified", { exact: true })).toBeVisible();
    await pub.close();

    // 14. Owner pauses and cleans up all created meetings & contacts
    await page.reload();
    await page.getByRole("button", { name: "Pause" }).first().click();
    await expect(page.getByTestId("my-meetings")).toContainText("(paused)");
    await page.getByTestId("remove-meeting").first().click();
    await expect(page.getByTestId("remove-meeting")).toHaveCount(1);
    await page.getByTestId("remove-meeting").first().click();
    await expect(page.getByTestId("my-meetings")).toContainText("No meetings yet");
    await page.getByTestId("remove-contact").first().click();
    await expect(page.getByTestId("remove-contact")).toHaveCount(1);
    await page.getByTestId("remove-contact").first().click();
    await expect(page.getByTestId("my-contacts")).toContainText("No contacts yet");

    // 15. Member Profile Country Flag + Languages + Change Password + Self-Delete
    await page.goto("/community/settings");
    await page.locator('input[type="checkbox"]').first().uncheck(); // disable ghostMode
    await page.getByLabel("Country", { exact: true }).selectOption("BR");
    await page.getByRole("button", { name: "Portuguese", exact: true }).click();
    await page.getByRole("button", { name: "Italian", exact: true }).click();
    await page.getByLabel("Add new language").fill(`E2ELang${stamp}`);
    await page.getByTestId("add-language-btn").click();
    await expect(page.getByRole("button", { name: `E2ELang${stamp}`, exact: true })).toBeVisible();
    await page.getByLabel("Show languages to approved members").check();
    await page.getByRole("button", { name: "Save Privacy Settings" }).click();
    await expect(page.getByText("Saved!")).toBeVisible();

    await page.goto("/community/members");
    await expect(page.getByTestId("flag-BR").first()).toBeVisible();
    await expect(page.getByText("Portuguese").first()).toBeVisible();
    await expect(page.getByText("Italian").first()).toBeVisible();
    await expect(page.getByText(`E2ELang${stamp}`).first()).toBeVisible();

    await page.goto("/community/settings");
    await page.getByLabel("Current password").fill("OneDayAtATime2026!");
    await page.getByLabel("New password").fill("OneDayAtATime2027!");
    await page.getByRole("button", { name: "Update Password" }).click();
    await expect(page.getByTestId("password-msg")).toContainText("Password updated.");

    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await page.getByTestId("delete-account-btn").click();
    await page.waitForURL("**/en", { timeout: 15_000 });
    expect((await page.request.get("/api/auth/me")).status()).toBe(401);

    expect(errors).toEqual([]);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
