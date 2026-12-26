import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import type { User } from "@prisma/client";
import { decryptBuffer, decryptText, encryptBuffer, encryptText, isEncryptedBuffer } from "../src/lib/crypto";
import { generateResetToken, hashResetToken } from "../src/lib/email";
import { sanitizeMemberProfile } from "../src/lib/privacy";
import {
  canViewerAccessMediaRecord,
  canViewerSeeAlbumMedia,
  canViewerSeeScrap,
  canViewerSeeTaggedMedia,
} from "../src/lib/tags";
import { getSafeVideoEmbedUrl } from "../src/lib/youtube";
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppShareUrl,
  formatMeetingWhatsAppText,
  normalizePhoneForWhatsApp,
} from "../src/lib/whatsapp";
import { formatTimezoneLabel, minutesUntilMeeting } from "../src/lib/i18n";
import { resolveMediaAttachments } from "../src/lib/media";
import {
  kademliaDeleteRecord,
  kademliaReadMedia,
  kademliaStoreMedia,
} from "../src/lib/kademlia";
import {
  buildZoomAppDeepLink,
  buildZoomWebClientUrl,
  extractZoomMeetingDigits,
  normalizeZoomJoinUrl,
} from "../src/lib/zoom";
import {
  validateContactInput,
  validateMeetingInput,
  validateRegionName,
} from "../src/lib/listing-validation";

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    email: "private-login@example.com",
    passwordHash: "hashed-secret",
    role: "MEMBER",
    status: "APPROVED",
    assignedCity: null,
    displayName: "JakartaFriend",
    avatarUrl: null,
    bio: "One day at a time",
    whatsapp: "+62 812 1111 2222",
    contactEmail: "shareable@example.com",
    homeGroup: "Kemang Saturday",
    sobrietyDate: "2022-01-01",
    languages: "English, Indonesian",
    countryCode: null,
    locationName: null,
    lat: null,
    lng: null,
    locationLat: null,
    locationLng: null,
    locationArea: null,
    locationAddress: null,
    ghostMode: true,
    showWhatsapp: false,
    showEmail: false,
    showHomeGroup: false,
    showSobrietyDate: false,
    showLanguages: false,
    showCountry: true,
    showLocationArea: true,
    available12Step: false,
    availableToSponsor: false,
    inviteCodeUsed: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("Privacy & Anonymity Rules", () => {
  it("blocks unauthenticated and pending viewers completely", () => {
    const member = makeUser();
    expect(sanitizeMemberProfile(member, null)).toBeNull();
    expect(
      sanitizeMemberProfile(member, { id: "v1", role: "MEMBER", status: "PENDING" })
    ).toBeNull();
  });

  it("hides ghostMode members from the directory for other members", () => {
    const ghost = makeUser({ id: "u-ghost", ghostMode: true });
    const other = { id: "u-other", role: "MEMBER" as const, status: "APPROVED" as const };
    expect(sanitizeMemberProfile(ghost, other, { forDirectory: true })).toBeNull();
    expect(sanitizeMemberProfile(ghost, ghost, { forDirectory: true })).not.toBeNull();
  });

  it("masks contact and recovery fields unless explicitly toggled on", () => {
    const member = makeUser({ ghostMode: false });
    const viewer = { id: "u-viewer", role: "MEMBER" as const, status: "APPROVED" as const };

    const masked = sanitizeMemberProfile(member, viewer);
    expect(masked).not.toBeNull();
    expect(masked?.whatsapp).toBeNull();
    expect(masked?.contactEmail).toBeNull();
    expect(masked?.homeGroup).toBeNull();
    expect(masked?.sobrietyDate).toBeNull();
    expect(masked?.languages).toBeNull();
    expect((masked as unknown as Record<string, unknown>)?.passwordHash).toBeUndefined();
    expect((masked as unknown as Record<string, unknown>)?.email).toBeUndefined();

    const optedIn = makeUser({ ghostMode: false, showWhatsapp: true, showHomeGroup: true });
    const revealed = sanitizeMemberProfile(optedIn, viewer);
    expect(revealed?.whatsapp).toBe("+62 812 1111 2222");
    expect(revealed?.homeGroup).toBe("Kemang Saturday");
    expect(revealed?.contactEmail).toBeNull();
  });

  it("never exposes exact address or coordinates to other members and gates locationArea by showLocationArea", () => {
    const member = makeUser({
      ghostMode: false,
      locationLat: -6.2764,
      locationLng: 106.7421,
      locationAddress: "Jl. Bintaro Utama 3A No. 12",
      locationArea: "Bintaro",
      showLocationArea: true,
    });
    const other = { id: "u-other", role: "MEMBER" as const, status: "APPROVED" as const };

    const forOther = sanitizeMemberProfile(member, other);
    expect(forOther?.locationArea).toBe("Bintaro");
    expect(forOther?.locationAddress).toBeNull();
    expect(forOther?.locationLat).toBeNull();
    expect(forOther?.locationLng).toBeNull();

    const hiddenAreaMember = makeUser({
      ghostMode: false,
      locationLat: -6.2764,
      locationLng: 106.7421,
      locationAddress: "Jl. Bintaro Utama 3A No. 12",
      locationArea: "Bintaro",
      showLocationArea: false,
    });
    expect(sanitizeMemberProfile(hiddenAreaMember, other)?.locationArea).toBeNull();

    const forSelf = sanitizeMemberProfile(member, member);
    expect(forSelf?.locationArea).toBe("Bintaro");
    expect(forSelf?.locationAddress).toBe("Jl. Bintaro Utama 3A No. 12");
    expect(forSelf?.locationLat).toBe(-6.2764);
    expect(forSelf?.locationLng).toBe(106.7421);
  });
});

describe("Safe Video & Media Attachments", () => {
  it("converts valid YouTube and Vimeo links to safe embed URLs", () => {
    expect(getSafeVideoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    expect(getSafeVideoEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    expect(getSafeVideoEmbedUrl("https://vimeo.com/123456789")).toBe(
      "https://player.vimeo.com/video/123456789"
    );
  });

  it("rejects unsafe or unknown video URLs", () => {
    expect(getSafeVideoEmbedUrl("javascript:alert(1)")).toBeNull();
    expect(getSafeVideoEmbedUrl("https://evil.example.com/embed")).toBeNull();
  });

  it("resolves uploaded /api/media paths and external URLs uniformly", () => {
    expect(resolveMediaAttachments({ imageUrl: "/api/media/abc" })).toEqual({
      imageUrl: "/api/media/abc",
      videoUrl: null,
      youtubeUrl: null,
    });
    expect(
      resolveMediaAttachments({ youtubeUrl: "https://youtu.be/dQw4w9WgXcQ" })
    ).toEqual({
      imageUrl: null,
      videoUrl: null,
      youtubeUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(resolveMediaAttachments({ youtubeUrl: "javascript:alert(1)" }).error).toBeTruthy();
  });
});

describe("WhatsApp Announcement & Timezones", () => {
  it("formats bilingual WhatsApp announcement with Maps and Zoom links", () => {
    const text = formatMeetingWhatsAppText({
      title: "Kemang Saturday In-Person Meeting",
      titleId: "Pertemuan Tatap Muka Kemang",
      city: "jakarta",
      dayOfWeek: 6,
      time24: "10:00",
      timezone: "Asia/Jakarta",
      format: "IN_PERSON",
      accessType: "OPEN",
      venueName: "Koi Café",
      address: "Jl. Kemang Raya No.72b",
      lat: -6.2654,
      lng: 106.8147,
    });
    expect(text).toContain("Kemang Saturday In-Person Meeting");
    expect(text).toContain("WIB (UTC+7)");
    expect(text).toContain("https://maps.google.com/?q=-6.2654,106.8147");
    expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\uFFFD]/u.test(text)).toBe(false);
    expect(buildWhatsAppShareUrl(text)).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });

  it("normalizes Indonesian +62 and leading-0 phone numbers to WhatsApp Web links", () => {
    expect(normalizePhoneForWhatsApp("+62 811-8889-954")).toBe("628118889954");
    expect(normalizePhoneForWhatsApp("0813-5366-5032")).toBe("6281353665032");
    expect(buildWhatsAppDirectUrl("0813-5366-5032")).toBe("https://wa.me/6281353665032");
  });

  it("formats Indonesian timezones and computes upcoming minutes", () => {
    expect(formatTimezoneLabel("Asia/Jakarta")).toBe("WIB (UTC+7)");
    expect(formatTimezoneLabel("Asia/Makassar")).toBe("WITA (UTC+8)");
    expect(formatTimezoneLabel("Asia/Jayapura")).toBe("WIT (UTC+9)");

    const mins = minutesUntilMeeting(
      {
        id: "m1",
        dayOfWeek: 6,
        time24: "10:00",
        timezone: "Asia/Jakarta",
        isPaused: false,
        isActive: true,
      },
      new Date("2026-12-19T02:00:00Z") // Saturday 09:00 WIB
    );
    expect(mins).toBe(60);
  });
});

describe("Decentralized Encrypted Kademlia Media Store", () => {
  it("encrypts, stores, reads, and deletes chunked media manifests cleanly", async () => {
    const id = `test-${Date.now()}`;
    const sample = Buffer.from("AA-Indonesia-Video-Test-Payload");
    const stored = await kademliaStoreMedia(id, "video/mp4", sample);
    expect(stored.manifest.encrypted).toBe(true);
    expect(stored.manifest.totalBytes).toBe(sample.length);
    expect(stored.manifest.chunks.length).toBe(1);

    // Verify stored binary on disk is encrypted ciphertext (not plaintext)
    const diskBin = fs.readFileSync(
      path.join(process.cwd(), "kademlia-data", "mirror", `${id}.bin`)
    );
    expect(isEncryptedBuffer(diskBin)).toBe(true);
    expect(diskBin.includes(sample)).toBe(false);

    const loaded = await kademliaReadMedia(id);
    expect(loaded).not.toBeNull();
    expect(loaded?.contentType).toBe("video/mp4");
    expect(loaded?.bytes.toString()).toBe("AA-Indonesia-Video-Test-Payload");

    await kademliaDeleteRecord(id);
    const afterDelete = await kademliaReadMedia(id);
    expect(afterDelete).toBeNull();
  });
});

describe("AES-256-GCM Encryption & Member Tag Consent", () => {
  it("encrypts and decrypts text and binary payloads cleanly", () => {
    const plainText = "+62 811-8889-954";
    const cipherText = encryptText(plainText);
    expect(cipherText).toMatch(/^enc:v1:/);
    expect(cipherText).not.toContain("811-8889");
    expect(decryptText(cipherText)).toBe(plainText);
    expect(decryptText("legacy-plaintext")).toBe("legacy-plaintext");

    const plainBuf = Buffer.from("secret-image-bytes");
    const encBuf = encryptBuffer(plainBuf);
    expect(isEncryptedBuffer(encBuf)).toBe(true);
    expect(decryptBuffer(encBuf).equals(plainBuf)).toBe(true);
  });

  it("hides tagged media from other members until every tagged user approves", () => {
    expect(canViewerSeeTaggedMedia([], "viewer-1", "uploader-1")).toBe(true);

    const pendingTags = [
      { taggedUserId: "tagged-1", taggedById: "uploader-1", status: "PENDING" as const },
    ];
    expect(canViewerSeeTaggedMedia(pendingTags, "bystander-1", "uploader-1")).toBe(false);
    expect(canViewerSeeTaggedMedia(pendingTags, "uploader-1", "uploader-1")).toBe(true);
    expect(canViewerSeeTaggedMedia(pendingTags, "tagged-1", "uploader-1")).toBe(true);

    const approvedTags = [
      { taggedUserId: "tagged-1", taggedById: "uploader-1", status: "APPROVED" as const },
    ];
    expect(canViewerSeeTaggedMedia(approvedTags, "bystander-1", "uploader-1")).toBe(true);

    const rejectedTags = [
      { taggedUserId: "tagged-1", taggedById: "uploader-1", status: "REJECTED" as const },
    ];
    expect(canViewerSeeTaggedMedia(rejectedTags, "bystander-1", "uploader-1")).toBe(false);
  });

  it("keeps member albums private to owner unless tagged members approve", () => {
    // 0 tags -> owner sees, other enrolled member does NOT
    expect(canViewerSeeAlbumMedia([], "owner-1", "owner-1")).toBe(true);
    expect(canViewerSeeAlbumMedia([], "other-member", "owner-1")).toBe(false);

    // Pending tag -> owner and tagged member see, other member does NOT
    const pendingTags = [
      { taggedUserId: "tagged-1", taggedById: "owner-1", status: "PENDING" as const },
    ];
    expect(canViewerSeeAlbumMedia(pendingTags, "owner-1", "owner-1")).toBe(true);
    expect(canViewerSeeAlbumMedia(pendingTags, "tagged-1", "owner-1")).toBe(true);
    expect(canViewerSeeAlbumMedia(pendingTags, "other-member", "owner-1")).toBe(false);

    // Approved tag -> visible to all enrolled members
    const approvedTags = [
      { taggedUserId: "tagged-1", taggedById: "owner-1", status: "APPROVED" as const },
    ];
    expect(canViewerSeeAlbumMedia(approvedTags, "other-member", "owner-1")).toBe(true);
  });

  it("enforces Private vs Shared with Fellowship and tag consent on scrapbook posts", () => {
    const privateScrap = { authorId: "author-1", recipientId: "wall-1", isPublic: false };
    const publicScrap = { authorId: "author-1", recipientId: "wall-1", isPublic: true };

    // Private scrap with 0 tags -> author, recipient, and privileged see; bystander does NOT
    expect(canViewerSeeScrap(privateScrap, [], "author-1")).toBe(true);
    expect(canViewerSeeScrap(privateScrap, [], "wall-1")).toBe(true);
    expect(canViewerSeeScrap(privateScrap, [], "admin-1", true)).toBe(true);
    expect(canViewerSeeScrap(privateScrap, [], "bystander-1")).toBe(false);

    // Public scrap with 0 tags -> visible to all approved members
    expect(canViewerSeeScrap(publicScrap, [], "bystander-1")).toBe(true);

    // Public scrap with PENDING tag -> hidden from bystander until tagged member approves
    const pending = [
      { taggedUserId: "tagged-1", taggedById: "author-1", status: "PENDING" as const },
    ];
    expect(canViewerSeeScrap(publicScrap, pending, "bystander-1")).toBe(false);
    expect(canViewerSeeScrap(publicScrap, pending, "tagged-1")).toBe(true);

    const approved = [
      { taggedUserId: "tagged-1", taggedById: "author-1", status: "APPROVED" as const },
    ];
    expect(canViewerSeeScrap(privateScrap, approved, "bystander-1")).toBe(true);
    expect(canViewerSeeScrap(publicScrap, approved, "bystander-1")).toBe(true);
  });

  it("allows tagged member (non-admin) to preview PENDING media while blocking unrelated members", () => {
    const pendingTag = [
      { taggedUserId: "tagged-member", taggedById: "uploader-1", status: "PENDING" as const },
    ];

    expect(
      canViewerAccessMediaRecord({
        viewerId: "tagged-member",
        viewerIsPrivileged: false,
        albumPhoto: { album: { userId: "uploader-1", isPublic: false }, tags: pendingTag },
      })
    ).toBe(true);
    expect(
      canViewerAccessMediaRecord({
        viewerId: "unrelated-member",
        viewerIsPrivileged: false,
        albumPhoto: { album: { userId: "uploader-1", isPublic: false }, tags: pendingTag },
      })
    ).toBe(false);

    expect(
      canViewerAccessMediaRecord({
        viewerId: "tagged-member",
        viewerIsPrivileged: false,
        scrap: { authorId: "uploader-1", recipientId: "uploader-1", isPublic: false, tags: pendingTag },
      })
    ).toBe(true);
    expect(
      canViewerAccessMediaRecord({
        viewerId: "unrelated-member",
        viewerIsPrivileged: false,
        scrap: { authorId: "uploader-1", recipientId: "uploader-1", isPublic: false, tags: pendingTag },
      })
    ).toBe(false);

    expect(
      canViewerAccessMediaRecord({
        viewerId: "tagged-member",
        viewerIsPrivileged: false,
        directTags: pendingTag,
      })
    ).toBe(true);
    expect(
      canViewerAccessMediaRecord({
        viewerId: "unrelated-member",
        viewerIsPrivileged: false,
        directTags: pendingTag,
      })
    ).toBe(false);
  });
});

describe("Zoom Join Link Normalization & Multi-Browser Helpers", () => {
  it("normalizes bare Zoom URLs, builds URLs from Meeting ID, and rejects unsafe schemes", () => {
    expect(normalizeZoomJoinUrl("us02web.zoom.us/j/5849156641", null)).toBe(
      "https://us02web.zoom.us/j/5849156641"
    );
    expect(normalizeZoomJoinUrl(null, "584 915 6641")).toBe(
      "https://us02web.zoom.us/j/5849156641"
    );
    expect(normalizeZoomJoinUrl("javascript:alert(1)", null)).toBeNull();
    expect(extractZoomMeetingDigits("834-265-13716", null)).toBe("83426513716");
  });

  it("builds Zoom Web Client and native Zoom app deep links with passcode", () => {
    expect(
      buildZoomWebClientUrl("https://us02web.zoom.us/j/83426513716", "834-265-13716", "324871")
    ).toBe("https://app.zoom.us/wc/join/83426513716?pwd=324871");
    expect(
      buildZoomAppDeepLink("https://us02web.zoom.us/j/83426513716", "834-265-13716", "324871")
    ).toBe("zoommtg://zoom.us/join?confno=83426513716&pwd=324871");
  });
});

describe("Listing Validation (Meetings, Contacts, Hometowns)", () => {
  it("requires Zoom link or ID for Hybrid and Zoom meetings with actionable guidance", () => {
    const hybridMissing = validateMeetingInput({
      title: "Kemang Evening",
      city: "paranagua",
      dayOfWeek: 1,
      time24: "09:00",
      format: "HYBRID",
      accessType: "OPEN",
      lat: -6.27887,
      lng: 106.750129,
    });
    expect(hybridMissing).toEqual({
      field: "zoomUrl",
      error:
        "To publish a Hybrid meeting, please enter either a Zoom link or a Zoom meeting ID (or change Format to In person).",
    });

    const zoomMissingId = validateMeetingInput(
      {
        title: "Zoom Morning",
        city: "jakarta",
        dayOfWeek: 2,
        time24: "08:00",
        format: "ZOOM",
        accessType: "OPEN",
      },
      "id"
    );
    expect(zoomMissingId?.field).toBe("zoomUrl");
    expect(zoomMissingId?.error).toContain("tautan Zoom");
  });

  it("rejects unsupported accessType values and accepts valid Hybrid or In-person meetings", () => {
    const badAccess = validateMeetingInput({
      title: "Kemang Evening",
      city: "paranagua",
      dayOfWeek: 1,
      time24: "09:00",
      format: "HYBRID",
      accessType: "BEGINNERS",
      lat: -6.27887,
      lng: 106.750129,
      zoomMeetingId: "584 915 6641",
    });
    expect(badAccess?.field).toBe("accessType");

    expect(
      validateMeetingInput({
        title: "Kemang Evening",
        city: "paranagua",
        dayOfWeek: 1,
        time24: "09:00",
        format: "HYBRID",
        accessType: "OPEN",
        lat: -6.27887,
        lng: 106.750129,
        zoomMeetingId: "584 915 6641",
        mediaUrl: "/api/media/abc",
      })
    ).toBeNull();

    expect(
      validateMeetingInput({
        title: "Paranagua In Person",
        city: "paranagua",
        dayOfWeek: 1,
        time24: "09:00",
        format: "IN_PERSON",
        accessType: "OPEN",
        lat: -6.27887,
        lng: 106.750129,
      })
    ).toBeNull();
  });

  it("validates In-person venue/pin, Zoom link/ID formats, coordinates, contacts, and hometowns", () => {
    expect(
      validateMeetingInput({
        title: "No Location",
        city: "jakarta",
        dayOfWeek: 0,
        time24: "20:00",
        format: "IN_PERSON",
        accessType: "OPEN",
      })?.field
    ).toBe("venueName");

    expect(
      validateMeetingInput({
        title: "Bad Zoom URL",
        city: "jakarta",
        dayOfWeek: 0,
        time24: "20:00",
        format: "ZOOM",
        zoomUrl: "javascript:alert(1)",
      })?.field
    ).toBe("zoomUrl");

    expect(
      validateMeetingInput({
        title: "Bad Zoom ID",
        city: "jakarta",
        dayOfWeek: 0,
        time24: "20:00",
        format: "ZOOM",
        zoomMeetingId: "123",
      })?.field
    ).toBe("zoomMeetingId");

    expect(
      validateContactInput({ firstName: "Alex", region: "loners", phone: "", email: "" })?.field
    ).toBe("phone");
    expect(
      validateContactInput({ firstName: "Alex", region: "loners", phone: "123", email: "" })?.field
    ).toBe("phone");
    expect(
      validateContactInput({ firstName: "Alex", region: "loners", phone: "", email: "not-email" })
        ?.field
    ).toBe("email");
    expect(
      validateContactInput({
        firstName: "Alex",
        region: "loners",
        phone: "+62 812 3456 7890",
        email: "alex@example.com",
      })
    ).toBeNull();

    expect(validateRegionName("A")?.field).toBe("newRegion");
    expect(validateRegionName("Paranagua")).toBeNull();
  });
});

describe("Password Reset Token Helpers", () => {
  it("generates unique 64-char hex tokens and deterministic SHA-256 hashes", () => {
    const first = generateResetToken();
    const second = generateResetToken();

    expect(first.rawToken).toMatch(/^[a-f0-9]{64}$/);
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(first.rawToken).not.toBe(first.tokenHash);
    expect(first.rawToken).not.toBe(second.rawToken);
    expect(hashResetToken(first.rawToken)).toBe(first.tokenHash);
    expect(hashResetToken(`  ${first.rawToken}  `)).toBe(first.tokenHash);
  });
});
