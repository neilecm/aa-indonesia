"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JoinZoomButton } from "@/components/JoinZoomButton";
import { MapPinPicker } from "@/components/MapPinPicker";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "@/components/MediaAttachmentFields";
import { COUNTRY_OPTIONS, CountryFlag, LanguagePills } from "@/components/CountryFlag";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/components/LanguageProvider";
import { STALE_LISTING_DAYS } from "@/lib/listings";
import {
  validateContactInput,
  validateMeetingInput,
  validateRegionName,
  type ContactFieldKey,
  type MeetingFieldKey,
} from "@/lib/listing-validation";

function getExpiryBadge(lastConfirmedAt: string): string | null {
  const days = Math.floor((Date.now() - new Date(lastConfirmedAt).getTime()) / 86400000);
  if (days >= STALE_LISTING_DAYS) return "Expired — click Still active to republish";
  if (days >= STALE_LISTING_DAYS - 15) return "Expiring soon — click Still active";
  return null;
}

function formatCityLabel(slug: string, list: { slug: string; name: string }[]): string {
  const match = list.find((r) => r.slug === slug);
  if (match) return match.name;
  return slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

interface FormFeedback {
  text: string;
  isError: boolean;
}

interface Region {
  slug: string;
  name: string;
}
interface MyMeeting {
  id: string;
  title: string;
  city: string;
  dayOfWeek: number;
  time24: string;
  format: string;
  accessType: string;
  venueName: string | null;
  address: string | null;
  entryNotes: string | null;
  contactNote: string | null;
  lat: number | null;
  lng: number | null;
  imageUrl: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  isPaused: boolean;
  isVerified: boolean;
  isHiddenByReport: boolean;
  lastConfirmedAt: string;
  zoomUrl: string | null;
  zoomMeetingId: string | null;
  zoomPasscode: string | null;
}
interface MyContact {
  id: string;
  firstName: string;
  region: string;
  locationName: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  email: string | null;
  languages: string;
  countryCode: string | null;
  notes: string | null;
  audience: string;
  showPhonePublic: boolean;
  showEmailPublic: boolean;
  isVerified: boolean;
  isHiddenByReport: boolean;
  lastConfirmedAt: string;
}

const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BUILTIN: Region[] = [
  { slug: "jakarta", name: "Jakarta" },
  { slug: "tangerang", name: "BSD - Tangerang" },
  { slug: "surabaya", name: "Surabaya" },
  { slug: "jakarta-alanon", name: "Jakarta (Al-Anon)" },
  { slug: "bali-alanon", name: "Bali (Al-Anon)" },
];
const CONTACT_REGIONS: Region[] = [
  { slug: "jakarta", name: "Jakarta" },
  { slug: "surabaya", name: "Surabaya" },
  { slug: "loners", name: "Loner (outside main cities)" },
  { slug: "al-anon", name: "Al-Anon" },
];

const inputBase = "w-full rounded-xl border bg-white px-3 py-2 text-sm transition";
const inputNormal = `${inputBase} border-slate-300`;
const inputError = `${inputBase} border-red-500 ring-2 ring-red-100`;
const labelCls = "mb-1 block text-xs font-semibold text-[#1f1f1f]";
const btn =
  "inline-flex w-fit shrink-0 items-center justify-center rounded-xl bg-[#0b57d0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0842a0] disabled:cursor-not-allowed disabled:opacity-50";
const pill =
  "rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#1f1f1f] hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50";

const EMPTY_MEETING = {
  title: "",
  city: "jakarta",
  dayOfWeek: 0,
  time24: "20:00",
  format: "ZOOM",
  accessType: "OPEN",
  venueName: "",
  address: "",
  entryNotes: "",
  contactNote: "",
  lat: "",
  lng: "",
  zoomUrl: "",
  zoomMeetingId: "",
  zoomPasscode: "",
  imageUrl: "",
};

const EMPTY_CONTACT = {
  firstName: "",
  region: "loners",
  audience: "GENERAL",
  locationName: "",
  lat: "",
  lng: "",
  phone: "",
  email: "",
  languages: "English",
  countryCode: "",
  notes: "",
  showPhonePublic: true,
  showEmailPublic: true,
};

function focusElement(el: HTMLElement | null) {
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  if (typeof (el as HTMLInputElement).focus === "function") {
    (el as HTMLInputElement).focus({ preventScroll: true });
  }
}

export default function MyListingsPage() {
  const { locale: lang, t } = useLanguage();
  const [regions, setRegions] = useState<Region[]>(BUILTIN);
  const [meetings, setMeetings] = useState<MyMeeting[]>([]);
  const [contacts, setContacts] = useState<MyContact[]>([]);
  const [msg, setMsg] = useState("");
  const [regionFeedback, setRegionFeedback] = useState<FormFeedback | null>(null);
  const [meetingFeedback, setMeetingFeedback] = useState<FormFeedback | null>(null);
  const [contactFeedback, setContactFeedback] = useState<FormFeedback | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyForm, setBusyForm] = useState<"region" | "meeting" | "contact" | null>(null);
  const [rowFeedback, setRowFeedback] = useState<Record<string, FormFeedback>>({});

  const [newRegion, setNewRegion] = useState("");
  const [regionError, setRegionError] = useState(false);

  const [m, setM] = useState(EMPTY_MEETING);
  const [meetingErrors, setMeetingErrors] = useState<Partial<Record<MeetingFieldKey, boolean>>>({});
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [editingMeetingId, setEditingMeetingId] = useState<string | null>(null);
  const [editingVideoUrl, setEditingVideoUrl] = useState<string | null>(null);

  const [c, setC] = useState(EMPTY_CONTACT);
  const [contactErrors, setContactErrors] = useState<Partial<Record<ContactFieldKey, boolean>>>({});
  const [editingContactId, setEditingContactId] = useState<string | null>(null);

  const newRegionRef = useRef<HTMLInputElement | null>(null);
  const meetingTitleRef = useRef<HTMLInputElement | null>(null);
  const meetingCityRef = useRef<HTMLSelectElement | null>(null);
  const meetingFormatRef = useRef<HTMLSelectElement | null>(null);
  const meetingAccessRef = useRef<HTMLSelectElement | null>(null);
  const meetingDayRef = useRef<HTMLSelectElement | null>(null);
  const meetingTimeRef = useRef<HTMLInputElement | null>(null);
  const meetingVenueRef = useRef<HTMLInputElement | null>(null);
  const meetingMapRef = useRef<HTMLDivElement | null>(null);
  const meetingZoomUrlRef = useRef<HTMLInputElement | null>(null);
  const meetingZoomIdRef = useRef<HTMLInputElement | null>(null);
  const meetingMediaRef = useRef<HTMLDivElement | null>(null);

  const contactNameRef = useRef<HTMLInputElement | null>(null);
  const contactRegionRef = useRef<HTMLSelectElement | null>(null);
  const contactPhoneRef = useRef<HTMLInputElement | null>(null);
  const contactEmailRef = useRef<HTMLInputElement | null>(null);
  const contactMapRef = useRef<HTMLDivElement | null>(null);

  const DAYS = lang === "id" ? DAYS_ID : DAYS_EN;

  const load = useCallback(async () => {
    const [r, mm, cc] = await Promise.all([
      fetch("/api/regions", { cache: "no-store" }).then((x) => x.json()),
      fetch("/api/meetings?mine=1", { cache: "no-store" }).then((x) => x.json()),
      fetch("/api/contacts?mine=1", { cache: "no-store" }).then((x) => x.json()),
    ]);
    const extra = ((r.regions ?? []) as Region[]).filter((x) => !BUILTIN.some((b) => b.slug === x.slug));
    setRegions([...BUILTIN, ...extra]);
    setMeetings(mm.meetings ?? []);
    setContacts(cc.contacts ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function focusMeetingField(field?: string) {
    switch (field) {
      case "title":
        focusElement(meetingTitleRef.current);
        break;
      case "city":
        focusElement(meetingCityRef.current);
        break;
      case "format":
        focusElement(meetingFormatRef.current);
        break;
      case "accessType":
        focusElement(meetingAccessRef.current);
        break;
      case "dayOfWeek":
        focusElement(meetingDayRef.current);
        break;
      case "time24":
        focusElement(meetingTimeRef.current);
        break;
      case "venueName":
      case "address":
        focusElement(meetingVenueRef.current);
        break;
      case "location":
        focusElement(meetingMapRef.current);
        break;
      case "zoomUrl":
        focusElement(meetingZoomUrlRef.current);
        break;
      case "zoomMeetingId":
        focusElement(meetingZoomIdRef.current);
        break;
      case "mediaUrl":
        focusElement(meetingMediaRef.current);
        break;
      default:
        break;
    }
  }

  function focusContactField(field?: string) {
    switch (field) {
      case "firstName":
        focusElement(contactNameRef.current);
        break;
      case "region":
        focusElement(contactRegionRef.current);
        break;
      case "phone":
        focusElement(contactPhoneRef.current);
        break;
      case "email":
        focusElement(contactEmailRef.current);
        break;
      case "location":
        focusElement(contactMapRef.current);
        break;
      default:
        break;
    }
  }

  async function addRegion(e: React.FormEvent) {
    e.preventDefault();
    if (busyForm) return;
    setRegionFeedback(null);
    setRegionError(false);

    const issue = validateRegionName(newRegion, lang);
    if (issue) {
      setRegionError(true);
      setRegionFeedback({ text: issue.error, isError: true });
      focusElement(newRegionRef.current);
      return;
    }

    setBusyForm("region");
    try {
      const res = await fetch("/api/regions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newRegion }),
      });
      const d = (await res.json().catch(() => null)) as {
        error?: string;
        region?: Region;
      } | null;
      if (!res.ok || !d?.region) {
        setRegionError(true);
        setRegionFeedback({
          text: d?.error ?? t.myListings.unexpectedServerError,
          isError: true,
        });
        focusElement(newRegionRef.current);
        return;
      }
      setRegionFeedback({
        text:
          lang === "id"
            ? `Kota asal "${d.region.name}" telah ditambahkan.`
            : `Hometown "${d.region.name}" is available.`,
        isError: false,
      });
      setNewRegion("");
      setM((p) => ({ ...p, city: d.region!.slug }));
      await load();
    } catch {
      setRegionFeedback({ text: t.myListings.unexpectedServerError, isError: true });
    } finally {
      setBusyForm(null);
    }
  }

  async function saveMeeting(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia || busyForm) return;
    setMeetingFeedback(null);
    setMeetingErrors({});

    const issue = validateMeetingInput(
      {
        title: m.title,
        city: m.city,
        dayOfWeek: m.dayOfWeek,
        time24: m.time24,
        format: m.format,
        accessType: m.accessType,
        venueName: m.venueName,
        address: m.address,
        lat: m.lat,
        lng: m.lng,
        zoomUrl: m.zoomUrl,
        zoomMeetingId: m.zoomMeetingId,
        mediaUrl: uploadedMedia ? undefined : m.imageUrl,
      },
      lang
    );

    if (issue) {
      const nextErrors: Partial<Record<MeetingFieldKey, boolean>> = {
        [issue.field]: true,
      };
      if (
        issue.field === "zoomUrl" &&
        m.format !== "IN_PERSON" &&
        !m.zoomUrl.trim() &&
        !m.zoomMeetingId.trim()
      ) {
        nextErrors.zoomMeetingId = true;
      }
      setMeetingErrors(nextErrors);
      setMeetingFeedback({ text: issue.error, isError: true });
      focusMeetingField(issue.field);
      return;
    }

    const rawMediaText = m.imageUrl.trim();
    const isLocalMedia =
      rawMediaText.startsWith("/api/media/") ||
      rawMediaText.startsWith("/uploads/") ||
      rawMediaText.startsWith("/venues/");

    let mediaPayload: {
      imageUrl?: string | null;
      videoUrl?: string | null;
      youtubeUrl?: string | null;
    } = {};

    if (uploadedMedia) {
      if (uploadedMedia.kind === "video") {
        mediaPayload = { videoUrl: uploadedMedia.url, imageUrl: null, youtubeUrl: null };
      } else {
        mediaPayload = { imageUrl: uploadedMedia.url, videoUrl: null, youtubeUrl: null };
      }
    } else if (rawMediaText) {
      if (isLocalMedia) {
        if (editingVideoUrl && rawMediaText === editingVideoUrl) {
          mediaPayload = { videoUrl: rawMediaText, imageUrl: null, youtubeUrl: null };
        } else {
          mediaPayload = { imageUrl: rawMediaText, videoUrl: null, youtubeUrl: null };
        }
      } else {
        mediaPayload = { imageUrl: null, videoUrl: null, youtubeUrl: rawMediaText };
      }
    } else if (editingMeetingId) {
      mediaPayload = { imageUrl: null, videoUrl: null, youtubeUrl: null };
    }

    const parsedLat = m.lat.trim() !== "" ? Number(m.lat) : null;
    const parsedLng = m.lng.trim() !== "" ? Number(m.lng) : null;
    const payload = {
      title: m.title.trim(),
      city: m.city,
      dayOfWeek: Number(m.dayOfWeek),
      time24: m.time24.trim(),
      format: m.format,
      accessType: m.accessType,
      venueName: m.venueName.trim(),
      address: m.address.trim(),
      entryNotes: m.entryNotes.trim(),
      contactNote: m.contactNote.trim(),
      lat: parsedLat,
      lng: parsedLng,
      zoomUrl: m.format === "IN_PERSON" ? "" : m.zoomUrl.trim(),
      zoomMeetingId: m.format === "IN_PERSON" ? "" : m.zoomMeetingId.trim(),
      zoomPasscode: m.format === "IN_PERSON" ? "" : m.zoomPasscode.trim(),
      ...mediaPayload,
    };

    const url = editingMeetingId ? `/api/meetings/${editingMeetingId}` : "/api/meetings";
    const method = editingMeetingId ? "PATCH" : "POST";

    setBusyForm("meeting");
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = (await res.json().catch(() => null)) as {
        error?: string;
        field?: MeetingFieldKey;
      } | null;
      if (!res.ok) {
        if (d?.field) {
          setMeetingErrors({ [d.field]: true });
          focusMeetingField(d.field);
        }
        setMeetingFeedback({
          text: d?.error ?? t.myListings.unexpectedServerError,
          isError: true,
        });
        return;
      }
      setMeetingFeedback({
        text: editingMeetingId ? t.myListings.meetingUpdated : t.myListings.meetingPublished,
        isError: false,
      });
      setEditingMeetingId(null);
      setEditingVideoUrl(null);
      setM(EMPTY_MEETING);
      setPhotoFile(null);
      setUploadedMedia(null);
      await load();
    } catch {
      setMeetingFeedback({ text: t.myListings.unexpectedServerError, isError: true });
    } finally {
      setBusyForm(null);
    }
  }

  function startEditMeeting(x: MyMeeting) {
    setMeetingFeedback(null);
    setMeetingErrors({});
    setEditingMeetingId(x.id);
    setEditingVideoUrl(x.videoUrl ?? null);
    setPhotoFile(null);
    setUploadedMedia(null);
    setM({
      title: x.title,
      city: x.city,
      dayOfWeek: x.dayOfWeek,
      time24: x.time24,
      format: x.format,
      accessType: x.accessType === "CLOSED" ? "CLOSED" : "OPEN",
      venueName: x.venueName ?? "",
      address: x.address ?? "",
      entryNotes: x.entryNotes ?? "",
      contactNote: x.contactNote ?? "",
      lat: x.lat != null ? String(x.lat) : "",
      lng: x.lng != null ? String(x.lng) : "",
      zoomUrl: x.zoomUrl ?? "",
      zoomMeetingId: x.zoomMeetingId ?? "",
      zoomPasscode: x.zoomPasscode ?? "",
      imageUrl: x.imageUrl ?? x.videoUrl ?? x.youtubeUrl ?? "",
    });
  }

  async function saveContact(e: React.FormEvent) {
    e.preventDefault();
    if (busyForm) return;
    setContactFeedback(null);
    setContactErrors({});

    const issue = validateContactInput(
      {
        firstName: c.firstName,
        region: c.region,
        phone: c.phone,
        email: c.email,
        lat: c.lat,
        lng: c.lng,
      },
      lang
    );

    if (issue) {
      const nextErrors: Partial<Record<ContactFieldKey, boolean>> = {
        [issue.field]: true,
      };
      if (issue.field === "phone" && !c.phone.trim() && !c.email.trim()) {
        nextErrors.email = true;
      }
      setContactErrors(nextErrors);
      setContactFeedback({ text: issue.error, isError: true });
      focusContactField(issue.field);
      return;
    }

    const url = editingContactId ? `/api/contacts/${editingContactId}` : "/api/contacts";
    const method = editingContactId ? "PATCH" : "POST";
    const payload = {
      ...c,
      firstName: c.firstName.trim(),
      phone: c.phone.trim(),
      email: c.email.trim(),
      lat: c.lat.trim() !== "" && !Number.isNaN(Number(c.lat)) ? Number(c.lat) : null,
      lng: c.lng.trim() !== "" && !Number.isNaN(Number(c.lng)) ? Number(c.lng) : null,
    };

    setBusyForm("contact");
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = (await res.json().catch(() => null)) as {
        error?: string;
        field?: ContactFieldKey;
      } | null;
      if (!res.ok) {
        if (d?.field) {
          setContactErrors({ [d.field]: true });
          focusContactField(d.field);
        }
        setContactFeedback({
          text: d?.error ?? t.myListings.unexpectedServerError,
          isError: true,
        });
        return;
      }
      setContactFeedback({
        text: editingContactId ? t.myListings.contactUpdated : t.myListings.contactPublished,
        isError: false,
      });
      setEditingContactId(null);
      setC(EMPTY_CONTACT);
      await load();
    } catch {
      setContactFeedback({ text: t.myListings.unexpectedServerError, isError: true });
    } finally {
      setBusyForm(null);
    }
  }

  function startEditContact(x: MyContact) {
    setContactFeedback(null);
    setContactErrors({});
    setEditingContactId(x.id);
    setC({
      firstName: x.firstName,
      region: x.region,
      audience: x.audience,
      locationName: x.locationName ?? "",
      lat: x.lat != null ? String(x.lat) : "",
      lng: x.lng != null ? String(x.lng) : "",
      phone: x.phone ?? "",
      email: x.email ?? "",
      languages: x.languages,
      countryCode: x.countryCode ?? "",
      notes: x.notes ?? "",
      showPhonePublic: x.showPhonePublic,
      showEmailPublic: x.showEmailPublic,
    });
  }

  async function confirmActive(type: "meetings" | "contacts", id: string) {
    if (busyId === id) return;
    setBusyId(id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const res = await fetch(`/api/${type}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        const errText = d?.error ?? t.myListings.unexpectedServerError;
        setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = lang === "id" ? "Status aktif diperbarui." : "Confirmed still active.";
      const nowIso = new Date().toISOString();
      if (type === "meetings") {
        setMeetings((prev) =>
          prev.map((item) => (item.id === id ? { ...item, lastConfirmedAt: nowIso } : item))
        );
      } else {
        setContacts((prev) =>
          prev.map((item) => (item.id === id ? { ...item, lastConfirmedAt: nowIso } : item))
        );
      }
      setRowFeedback((prev) => ({ ...prev, [id]: { text: okText, isError: false } }));
      setMsg(okText);
      await load();
    } catch {
      const errText = t.myListings.unexpectedServerError;
      setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function removeMeeting(id: string) {
    if (busyId === id) return;
    setBusyId(id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const res = await fetch(`/api/meetings/${id}`, { method: "DELETE" });
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        const errText = d?.error ?? t.myListings.unexpectedServerError;
        setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = lang === "id" ? "Pertemuan dihapus." : "Meeting removed.";
      setMeetings((prev) => prev.filter((item) => item.id !== id));
      if (editingMeetingId === id) {
        setEditingMeetingId(null);
        setEditingVideoUrl(null);
        setM(EMPTY_MEETING);
        setPhotoFile(null);
        setUploadedMedia(null);
      }
      setMeetingFeedback({ text: okText, isError: false });
      setMsg(okText);
      await load();
    } catch {
      const errText = t.myListings.unexpectedServerError;
      setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function togglePause(x: MyMeeting) {
    if (busyId === x.id) return;
    setBusyId(x.id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[x.id];
      return next;
    });
    const nextPaused = !x.isPaused;
    try {
      const res = await fetch(`/api/meetings/${x.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaused: nextPaused }),
      });
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        const errText = d?.error ?? t.myListings.unexpectedServerError;
        setRowFeedback((prev) => ({ ...prev, [x.id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = nextPaused
        ? lang === "id" ? "Pertemuan dijeda." : "Meeting paused."
        : lang === "id" ? "Pertemuan diaktifkan kembali." : "Meeting resumed.";
      setMeetings((prev) =>
        prev.map((item) => (item.id === x.id ? { ...item, isPaused: nextPaused } : item))
      );
      setRowFeedback((prev) => ({ ...prev, [x.id]: { text: okText, isError: false } }));
      setMsg(okText);
      await load();
    } catch {
      const errText = t.myListings.unexpectedServerError;
      setRowFeedback((prev) => ({ ...prev, [x.id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function removeContact(id: string) {
    if (busyId === id) return;
    setBusyId(id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        const errText = d?.error ?? t.myListings.unexpectedServerError;
        setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = lang === "id" ? "Kontak dihapus." : "Contact removed.";
      setContacts((prev) => prev.filter((item) => item.id !== id));
      if (editingContactId === id) {
        setEditingContactId(null);
        setC(EMPTY_CONTACT);
      }
      setContactFeedback({ text: okText, isError: false });
      setMsg(okText);
      await load();
    } catch {
      const errText = t.myListings.unexpectedServerError;
      setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1f1f1f]">
          {lang === "id" ? "Daftar Saya" : "My Listings"}
        </h1>
        <p className="mt-1 text-sm text-[#444746]">
          {lang === "id"
            ? "Tambah dan kelola pertemuan, kota asal, kontak Loner, Al-Anon, dan helpline Anda sendiri."
            : "Add and maintain your own meetings, hometown, Loner, Al-Anon and helpline contacts. You can edit, confirm, or remove your own listings anytime."}
        </p>
      </div>

      {msg && (
        <p role="status" data-testid="listing-msg" className="rounded-xl bg-[#f0f4f9] px-4 py-2 text-sm text-[#1f1f1f]">
          {msg}
        </p>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold">
          {lang === "id" ? "Tambah kota asal saya" : "Add my hometown"}
        </h2>
        <form onSubmit={addRegion} noValidate className="mt-3 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className={labelCls}>{lang === "id" ? "Nama kota *" : "Hometown name *"}</label>
              <input
                ref={newRegionRef}
                aria-label="Hometown name"
                className={regionError ? inputError : inputNormal}
                placeholder={lang === "id" ? "mis. Bandung" : "e.g. Bandung"}
                value={newRegion}
                onChange={(e) => {
                  setNewRegion(e.target.value);
                  if (regionError) setRegionError(false);
                }}
              />
            </div>
            <button className={btn} data-testid="add-region" disabled={busyForm === "region"}>
              {busyForm === "region"
                ? lang === "id" ? "Menambahkan..." : "Adding..."
                : lang === "id" ? "Tambah kota" : "Add hometown"}
            </button>
          </div>
          {regionFeedback && (
            <p
              role={regionFeedback.isError ? "alert" : "status"}
              data-testid="region-msg"
              className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                regionFeedback.isError
                  ? "border border-red-200 bg-red-50 text-red-700"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {regionFeedback.text}
            </p>
          )}
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">
            {editingMeetingId
              ? lang === "id" ? "Ubah pertemuan" : "Edit meeting"
              : lang === "id" ? "Tambah pertemuan" : "Add a meeting"}
          </h2>
          {editingMeetingId && (
            <button
              type="button"
              onClick={() => {
                setEditingMeetingId(null);
                setEditingVideoUrl(null);
                setM(EMPTY_MEETING);
                setPhotoFile(null);
                setUploadedMedia(null);
                setMeetingErrors({});
                setMeetingFeedback(null);
              }}
              className={pill}
            >
              {lang === "id" ? "Batal ubah" : "Cancel edit"}
            </button>
          )}
        </div>
        <form onSubmit={saveMeeting} noValidate className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>{lang === "id" ? "Nama pertemuan *" : "Meeting name *"}</label>
            <input
              ref={meetingTitleRef}
              aria-label="Meeting name"
              className={meetingErrors.title ? inputError : inputNormal}
              placeholder={lang === "id" ? "mis. Kemang Evening" : "e.g. Kemang Evening"}
              value={m.title}
              onChange={(e) => {
                setM({ ...m, title: e.target.value });
                if (meetingErrors.title) setMeetingErrors((p) => ({ ...p, title: false }));
              }}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Kota / wilayah *" : "City / area *"}</label>
            <select
              ref={meetingCityRef}
              aria-label="Hometown"
              className={meetingErrors.city ? inputError : inputNormal}
              value={m.city}
              onChange={(e) => {
                setM({ ...m, city: e.target.value });
                if (meetingErrors.city) setMeetingErrors((p) => ({ ...p, city: false }));
              }}
            >
              {regions.map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Format *" : "Format *"}</label>
            <select
              ref={meetingFormatRef}
              aria-label="Format"
              className={meetingErrors.format ? inputError : inputNormal}
              value={m.format}
              onChange={(e) => {
                const nextFormat = e.target.value;
                setM({ ...m, format: nextFormat });
                setMeetingErrors((p) => ({
                  ...p,
                  format: false,
                  ...(nextFormat === "IN_PERSON" ? { zoomUrl: false, zoomMeetingId: false } : {}),
                  ...(nextFormat === "ZOOM" ? { venueName: false } : {}),
                }));
              }}
            >
              <option value="ZOOM">Zoom</option>
              <option value="IN_PERSON">{lang === "id" ? "Tatap muka" : "In person"}</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Tipe akses *" : "Access type *"}</label>
            <select
              ref={meetingAccessRef}
              aria-label="Access type"
              className={meetingErrors.accessType ? inputError : inputNormal}
              value={m.accessType}
              onChange={(e) => {
                setM({ ...m, accessType: e.target.value });
                if (meetingErrors.accessType) setMeetingErrors((p) => ({ ...p, accessType: false }));
              }}
            >
              <option value="OPEN">{lang === "id" ? "Terbuka (Open)" : "Open"}</option>
              <option value="CLOSED">{lang === "id" ? "Tertutup (Closed)" : "Closed"}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Hari *" : "Day *"}</label>
            <select
              ref={meetingDayRef}
              aria-label="Day"
              className={meetingErrors.dayOfWeek ? inputError : inputNormal}
              value={m.dayOfWeek}
              onChange={(e) => {
                setM({ ...m, dayOfWeek: Number(e.target.value) });
                if (meetingErrors.dayOfWeek) setMeetingErrors((p) => ({ ...p, dayOfWeek: false }));
              }}
            >
              {DAYS.map((d, i) => (
                <option key={d} value={i}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Waktu *" : "Time *"}</label>
            <input
              ref={meetingTimeRef}
              aria-label="Time"
              type="time"
              className={meetingErrors.time24 ? inputError : inputNormal}
              value={m.time24}
              onChange={(e) => {
                setM({ ...m, time24: e.target.value });
                if (meetingErrors.time24) setMeetingErrors((p) => ({ ...p, time24: false }));
              }}
            />
          </div>
          <div>
            <label className={labelCls}>
              {lang === "id"
                ? `Nama tempat${m.format !== "ZOOM" ? " *" : ""}`
                : `Venue${m.format !== "ZOOM" ? " *" : ""}`}
            </label>
            <input
              ref={meetingVenueRef}
              aria-label="Venue"
              className={meetingErrors.venueName ? inputError : inputNormal}
              placeholder={lang === "id" ? "mis. KOI Kemang" : "e.g. KOI Kemang"}
              value={m.venueName}
              onChange={(e) => {
                setM({ ...m, venueName: e.target.value });
                if (meetingErrors.venueName) setMeetingErrors((p) => ({ ...p, venueName: false }));
              }}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Alamat" : "Address"}</label>
            <input
              aria-label="Address"
              className={meetingErrors.address ? inputError : inputNormal}
              placeholder={lang === "id" ? "mis. Jl. Kemang Raya No. 72" : "e.g. Jl. Kemang Raya No. 72"}
              value={m.address}
              onChange={(e) => {
                setM({ ...m, address: e.target.value });
                if (meetingErrors.venueName || meetingErrors.address) {
                  setMeetingErrors((p) => ({ ...p, venueName: false, address: false }));
                }
              }}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Catatan masuk / ruangan" : "Entry / room notes"}</label>
            <input
              aria-label="Entry notes"
              className={inputNormal}
              placeholder={lang === "id" ? "mis. Lantai 2" : "e.g. 2nd floor"}
              value={m.entryNotes}
              onChange={(e) => setM({ ...m, entryNotes: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Catatan kontak" : "Contact note"}</label>
            <input
              aria-label="Contact note"
              className={inputNormal}
              placeholder={lang === "id" ? "mis. Tanya staf tentang AA" : "e.g. Ask staff for AA"}
              value={m.contactNote}
              onChange={(e) => setM({ ...m, contactNote: e.target.value })}
            />
          </div>
          <div
            ref={meetingMapRef}
            className={`sm:col-span-2 ${meetingErrors.location ? "rounded-2xl ring-2 ring-red-200 p-1" : ""}`}
          >
            <MapPinPicker
              lat={m.lat}
              lng={m.lng}
              onChange={(lat, lng) => {
                setM({ ...m, lat, lng });
                if (meetingErrors.location || meetingErrors.venueName) {
                  setMeetingErrors((p) => ({ ...p, location: false, venueName: false }));
                }
              }}
              defaultSearch={[m.venueName, m.address, m.city].filter(Boolean).join(", ")}
              label={lang === "id" ? "Pin Lokasi Google Maps (Cari alamat atau klik peta)" : "Google Maps Location Pin (Search address or click map to drop pin)"}
            />
          </div>
          {m.format !== "IN_PERSON" ? (
            <>
              <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#444746]">
                {t.myListings.zoomRequiredHelper}
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Zoom link *</label>
                <input
                  ref={meetingZoomUrlRef}
                  aria-label="Zoom link"
                  className={meetingErrors.zoomUrl ? inputError : inputNormal}
                  placeholder="https://us02web.zoom.us/j/... (or fill Zoom meeting ID below)"
                  value={m.zoomUrl}
                  onChange={(e) => {
                    setM({ ...m, zoomUrl: e.target.value });
                    if (meetingErrors.zoomUrl || meetingErrors.zoomMeetingId) {
                      setMeetingErrors((p) => ({ ...p, zoomUrl: false, zoomMeetingId: false }));
                    }
                  }}
                />
              </div>
              <div>
                <label className={labelCls}>Zoom meeting ID *</label>
                <input
                  ref={meetingZoomIdRef}
                  aria-label="Zoom ID"
                  className={meetingErrors.zoomMeetingId ? inputError : inputNormal}
                  placeholder="e.g. 584 915 6641"
                  value={m.zoomMeetingId}
                  onChange={(e) => {
                    setM({ ...m, zoomMeetingId: e.target.value });
                    if (meetingErrors.zoomUrl || meetingErrors.zoomMeetingId) {
                      setMeetingErrors((p) => ({ ...p, zoomUrl: false, zoomMeetingId: false }));
                    }
                  }}
                />
              </div>
              <div>
                <label className={labelCls}>Passcode</label>
                <input
                  aria-label="Zoom passcode"
                  className={inputNormal}
                  placeholder="e.g. 120120"
                  value={m.zoomPasscode}
                  onChange={(e) => setM({ ...m, zoomPasscode: e.target.value })}
                />
              </div>
            </>
          ) : (
            <div className="sm:col-span-2 text-xs text-slate-500">
              {t.myListings.zoomOptionalNote}
            </div>
          )}
          <div
            ref={meetingMediaRef}
            className={`sm:col-span-2 ${meetingErrors.mediaUrl ? "rounded-2xl ring-2 ring-red-200 p-1" : ""}`}
          >
            <MediaAttachmentFields
              file={photoFile}
              onFileChange={(f) => {
                setPhotoFile(f);
                if (meetingErrors.mediaUrl) setMeetingErrors((p) => ({ ...p, mediaUrl: false }));
              }}
              url={m.imageUrl}
              onUrlChange={(val) => {
                setM({ ...m, imageUrl: val });
                if (meetingErrors.mediaUrl) setMeetingErrors((p) => ({ ...p, mediaUrl: false }));
              }}
              uploadLabel={lang === "id" ? "Unggah foto tempat (opsional)" : "Upload venue photo (optional)"}
              uploadedMedia={uploadedMedia}
              onUploadedChange={setUploadedMedia}
              onUploadingChange={setIsUploadingMedia}
              compact
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            {meetingFeedback && (
              <p
                role={meetingFeedback.isError ? "alert" : "status"}
                data-testid="meeting-msg"
                className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                  meetingFeedback.isError
                    ? "border border-red-200 bg-red-50 text-red-700"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {meetingFeedback.text}
              </p>
            )}
            <button
              className={btn}
              data-testid="add-meeting"
              disabled={isUploadingMedia || busyForm === "meeting"}
            >
              {isUploadingMedia
                ? lang === "id" ? "Mengunggah media..." : "Uploading media..."
                : busyForm === "meeting"
                  ? lang === "id" ? "Menyimpan..." : "Saving..."
                  : editingMeetingId
                    ? lang === "id" ? "Simpan perubahan" : "Save changes"
                    : lang === "id" ? "Terbitkan pertemuan" : "Publish meeting"}
            </button>
          </div>
        </form>
        <ul className="mt-4 divide-y divide-slate-100" data-testid="my-meetings">
          {meetings.length === 0 && (
            <li className="py-2 text-sm text-[#444746]">
              {lang === "id"
                ? "Anda belum menerbitkan pertemuan. Gunakan formulir di atas untuk menambahkan."
                : "You haven't published any meetings yet. Use the form above to add one."}
            </li>
          )}
          {meetings.map((x) => (
            <li key={x.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{x.title}{x.isPaused ? " (paused)" : ""}</span>
                    {x.isVerified && (
                      <span className="rounded-full bg-[#e8f0fe] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0]">
                        Verified
                      </span>
                    )}
                    {x.isHiddenByReport && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700">
                        Hidden for review
                      </span>
                    )}
                    {getExpiryBadge(x.lastConfirmedAt) && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        {getExpiryBadge(x.lastConfirmedAt)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#444746]">
                    {DAYS[x.dayOfWeek]} {x.time24} - {formatCityLabel(x.city, regions)} • Confirmed{" "}
                    {new Date(x.lastConfirmedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" })}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {x.format !== "IN_PERSON" && Boolean(x.zoomUrl || x.zoomMeetingId) && (
                    <JoinZoomButton meetingTitle={x.title} format={x.format} zoomUrl={x.zoomUrl} zoomMeetingId={x.zoomMeetingId} />
                  )}
                  <button type="button" disabled={busyId === x.id} onClick={() => startEditMeeting(x)} className={pill} data-testid="edit-meeting">
                    {lang === "id" ? "Ubah" : "Edit"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => confirmActive("meetings", x.id)} className={pill} data-testid="confirm-meeting">
                    {lang === "id" ? "Masih aktif" : "Still active"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => togglePause(x)} className={pill} data-testid="toggle-pause-meeting">
                    {x.isPaused ? (lang === "id" ? "Aktifkan" : "Resume") : (lang === "id" ? "Jeda" : "Pause")}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => removeMeeting(x.id)} className={pill} data-testid="remove-meeting">
                    {lang === "id" ? "Hapus" : "Remove"}
                  </button>
                </div>
              </div>
              {rowFeedback[x.id] && (
                <p
                  role={rowFeedback[x.id].isError ? "alert" : "status"}
                  data-testid={`meeting-row-msg-${x.id}`}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                    rowFeedback[x.id].isError
                      ? "border border-red-200 bg-red-50 text-red-700"
                      : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {rowFeedback[x.id].text}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">
            {editingContactId
              ? lang === "id" ? "Ubah kontak" : "Edit contact"
              : lang === "id" ? "Tambah kontak Loner, Al-Anon, atau helpline" : "Add a Loner, Al-Anon, or helpline contact"}
          </h2>
          {editingContactId && (
            <button
              type="button"
              onClick={() => {
                setEditingContactId(null);
                setC(EMPTY_CONTACT);
                setContactErrors({});
                setContactFeedback(null);
              }}
              className={pill}
            >
              {lang === "id" ? "Batal ubah" : "Cancel edit"}
            </button>
          )}
        </div>
        <form onSubmit={saveContact} noValidate className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{lang === "id" ? "Nama panggilan / inisial *" : "First name or alias *"}</label>
            <input
              ref={contactNameRef}
              aria-label="First name"
              className={contactErrors.firstName ? inputError : inputNormal}
              placeholder={lang === "id" ? "mis. Alex" : "e.g. Alex"}
              value={c.firstName}
              onChange={(e) => {
                setC({ ...c, firstName: e.target.value });
                if (contactErrors.firstName) setContactErrors((p) => ({ ...p, firstName: false }));
              }}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Jenis / wilayah kontak *" : "Listing type / Area *"}</label>
            <select
              ref={contactRegionRef}
              aria-label="Contact type"
              className={contactErrors.region ? inputError : inputNormal}
              value={c.region}
              onChange={(e) => {
                setC({ ...c, region: e.target.value });
                if (contactErrors.region) setContactErrors((p) => ({ ...p, region: false }));
              }}
            >
              {CONTACT_REGIONS.concat(regions.filter((r) => !BUILTIN.some((b) => b.slug === r.slug))).map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Nomor WhatsApp" : "WhatsApp phone"}</label>
            <input
              ref={contactPhoneRef}
              aria-label="Phone"
              className={contactErrors.phone ? inputError : inputNormal}
              placeholder="e.g. +62 812 3456 7890"
              value={c.phone}
              onChange={(e) => {
                setC({ ...c, phone: e.target.value });
                if (contactErrors.phone || contactErrors.email) {
                  setContactErrors((p) => ({ ...p, phone: false, email: false }));
                }
              }}
            />
          </div>
          <div>
            <label className={labelCls}>Email (optional if phone given)</label>
            <input
              ref={contactEmailRef}
              aria-label="Email"
              type="email"
              className={contactErrors.email ? inputError : inputNormal}
              placeholder="e.g. name@example.com"
              value={c.email}
              onChange={(e) => {
                setC({ ...c, email: e.target.value });
                if (contactErrors.phone || contactErrors.email) {
                  setContactErrors((p) => ({ ...p, phone: false, email: false }));
                }
              }}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Siapa yang dapat menghubungi" : "Who can contact"}</label>
            <select aria-label="Audience" className={inputNormal} value={c.audience} onChange={(e) => setC({ ...c, audience: e.target.value })}>
              <option value="GENERAL">{lang === "id" ? "Umum" : "Everyone"}</option>
              <option value="MEN">{lang === "id" ? "Pria" : "Men"}</option>
              <option value="WOMEN">{lang === "id" ? "Wanita" : "Women"}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Bendera negara (opsional)" : "Country flag (optional)"}</label>
            <select aria-label="Country" className={inputNormal} value={c.countryCode} onChange={(e) => setC({ ...c, countryCode: e.target.value })}>
              <option value="">{lang === "id" ? "Pilih negara" : "Select a country"}</option>
              {COUNTRY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.name} ({opt.code})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{lang === "id" ? "Bahasa yang digunakan" : "Languages Spoken"}</label>
            <LanguageSelector
              value={c.languages}
              onChange={(next) => setC({ ...c, languages: next })}
              placeholder={lang === "id" ? "Tambah bahasa baru (mis. Italia)" : "Add new language (e.g. Italian, Thai)"}
              addLabel={lang === "id" ? "Tambah" : "Add"}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Kota / wilayah (opsional)" : "City / area (optional)"}</label>
            <input aria-label="Contact location" className={inputNormal} placeholder={lang === "id" ? "Kota / lokasi (mis. Sumbawa, Kemang)" : "e.g. Sumbawa, Kemang"} value={c.locationName} onChange={(e) => setC({ ...c, locationName: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Catatan singkat (opsional)" : "Short notes (optional)"}</label>
            <input aria-label="Notes" className={inputNormal} placeholder={lang === "id" ? "mis. Hubungi setelah jam 6 sore" : "e.g. Call after 6 PM or text first"} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} />
          </div>
          <div
            ref={contactMapRef}
            className={`sm:col-span-2 ${contactErrors.location ? "rounded-2xl ring-2 ring-red-200 p-1" : ""}`}
          >
            <MapPinPicker
              lat={c.lat}
              lng={c.lng}
              onChange={(lat, lng) => {
                setC({ ...c, lat, lng });
                if (contactErrors.location) setContactErrors((p) => ({ ...p, location: false }));
              }}
              label={lang === "id" ? "Pin Lokasi Google Maps Kontak (opsional)" : "Contact Google Maps Pin (optional)"}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-[#444746]">
                <input
                  type="checkbox"
                  checked={c.showPhonePublic}
                  onChange={(e) => setC({ ...c, showPhonePublic: e.target.checked })}
                />
                <span>{lang === "id" ? "Tampilkan nomor ke pengunjung umum" : "Show phone to public visitors"}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#444746]">
                <input
                  type="checkbox"
                  checked={c.showEmailPublic}
                  onChange={(e) => setC({ ...c, showEmailPublic: e.target.checked })}
                />
                <span>{lang === "id" ? "Tampilkan email ke pengunjung umum" : "Show email to public visitors"}</span>
              </label>
            </div>
            <p className="text-[11px] text-slate-500">
              {lang === "id"
                ? "Jika tidak dicentang, nomor atau email Anda akan tampil sebagai 'Khusus anggota' bagi pengunjung yang belum masuk."
                : "When unchecked, your phone or email shows as 'Members only' to logged-out visitors."}
            </p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            {contactFeedback && (
              <p
                role={contactFeedback.isError ? "alert" : "status"}
                data-testid="contact-msg"
                className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                  contactFeedback.isError
                    ? "border border-red-200 bg-red-50 text-red-700"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {contactFeedback.text}
              </p>
            )}
            <button className={btn} data-testid="add-contact" disabled={busyForm === "contact"}>
              {busyForm === "contact"
                ? lang === "id" ? "Menyimpan..." : "Saving..."
                : editingContactId
                  ? lang === "id" ? "Simpan kontak" : "Save contact"
                  : lang === "id" ? "Terbitkan kontak" : "Publish contact"}
            </button>
          </div>
        </form>
        <ul className="mt-4 divide-y divide-slate-100" data-testid="my-contacts">
          {contacts.length === 0 && (
            <li className="py-2 text-sm text-[#444746]">
              {lang === "id"
                ? "Anda belum menambahkan kontak Loner, Al-Anon, atau helpline."
                : "You haven't added any Loner, Al-Anon, or helpline contacts yet."}
            </li>
          )}
          {contacts.map((x) => (
            <li key={x.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <CountryFlag code={x.countryCode} />
                    <span>{x.firstName} - {x.region}</span>
                    <LanguagePills languages={x.languages} />
                    {x.isHiddenByReport && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700">
                        Hidden for review
                      </span>
                    )}
                    {getExpiryBadge(x.lastConfirmedAt) && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        {getExpiryBadge(x.lastConfirmedAt)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#444746]">
                    Phone: {x.showPhonePublic ? "Public" : "Members only"} • Email:{" "}
                    {x.showEmailPublic ? "Public" : "Members only"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" disabled={busyId === x.id} onClick={() => startEditContact(x)} className={pill} data-testid="edit-contact">
                    {lang === "id" ? "Ubah" : "Edit"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => confirmActive("contacts", x.id)} className={pill} data-testid="confirm-contact">
                    {lang === "id" ? "Masih aktif" : "Still active"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => removeContact(x.id)} className={pill} data-testid="remove-contact">
                    {lang === "id" ? "Hapus" : "Remove"}
                  </button>
                </div>
              </div>
              {rowFeedback[x.id] && (
                <p
                  role={rowFeedback[x.id].isError ? "alert" : "status"}
                  data-testid={`contact-row-msg-${x.id}`}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                    rowFeedback[x.id].isError
                      ? "border border-red-200 bg-red-50 text-red-700"
                      : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {rowFeedback[x.id].text}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
