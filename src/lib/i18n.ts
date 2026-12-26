import { buildWhatsAppShareUrl } from "./whatsapp";

export { buildWhatsAppShareUrl };

export type Locale = "en" | "id";

export function normalizeLocale(value: string | undefined): Locale {
  return value === "id" ? "id" : "en";
}

export const DAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const DAYS_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export function formatDay(dayOfWeek: number, locale: Locale): string {
  const list = locale === "id" ? DAYS_ID : DAYS_EN;
  return list[((dayOfWeek % 7) + 7) % 7] ?? "Sunday";
}

export function formatTimezoneLabel(tz: string): string {
  switch (tz) {
    case "Asia/Jakarta":
      return "WIB (UTC+7)";
    case "Asia/Makassar":
      return "WITA (UTC+8)";
    case "Asia/Jayapura":
      return "WIT (UTC+9)";
    default:
      return tz;
  }
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export interface MeetingLike {
  id: string;
  dayOfWeek: number;
  time24: string;
  timezone: string;
  isPaused: boolean;
  isActive: boolean;
}

/**
 * Returns minutes until next occurrence of a weekly meeting from `now`.
 */
export function minutesUntilMeeting(meeting: MeetingLike, now = new Date()): number {
  const offsetHours =
    meeting.timezone === "Asia/Makassar" ? 8 : meeting.timezone === "Asia/Jayapura" ? 9 : 7;

  const nowUtcMs = now.getTime();
  const localMs = nowUtcMs + offsetHours * 3600_000;
  const localNow = new Date(localMs);

  const curDay = localNow.getUTCDay();
  const curMinutes = localNow.getUTCHours() * 60 + localNow.getUTCMinutes();

  const [hStr, mStr] = meeting.time24.split(":");
  const targetMinutes = Number(hStr) * 60 + Number(mStr);

  const dayDiff = (meeting.dayOfWeek - curDay + 7) % 7;
  let totalMinDiff = dayDiff * 1440 + (targetMinutes - curMinutes);
  if (totalMinDiff < -60) {
    totalMinDiff += 7 * 1440;
  }
  return totalMinDiff;
}

export function getDictionaries(locale: Locale) {
  if (locale === "id") {
    return {
      siteTitle: "Alcoholics Anonymous Indonesia",
      tagline: "Sehari Demi Sehari — Dukungan Pemulihan Alkohol di Jakarta & Seluruh Indonesia",
      nav: {
        home: "Beranda",
        meetings: "Jadwal Pertemuan",
        contact: "Kontak & Bantuan",
        resources: "Informasi & Literatur",
        alAnon: "Al-Anon",
        loners: "Anggota Perorangan",
        community: "Komunitas Anggota",
        manage: "Kelola Jadwal",
        login: "Masuk Anggota",
        switchAccount: "Ganti Akun",
        signOut: "Keluar",
      },
      hero: {
        badge: "Gratis • Anonim • Terbuka untuk Siapa Saja yang Ingin Berhenti Minum",
        title: "Punya Masalah dengan Alkohol? Anda Tidak Sendirian.",
        subtitle:
          "Alcoholics Anonymous (A.A.) Jakarta & Indonesia menyambut warga lokal maupun pengunjung dari seluruh dunia. Temukan pertemuan tatap muka atau Zoom dalam hitungan detik—tanpa pendaftaran.",
        findMeeting: "Cari Pertemuan Terdekat",
        callNow: "Hubungi Seseorang Sekarang",
        nextMeetingLabel: "Pertemuan Berikutnya",
      },
      common: {
        openMeeting: "Pertemuan Terbuka",
        closedMeeting: "Pertemuan Tertutup",
        zoomMeeting: "Online via Zoom",
        inPerson: "Tatap Muka",
        hybrid: "Hybrid",
        paused: "Sementara Ditunda",
        openInGoogleMaps: "Buka di Google Maps",
        downloadPdf: "Unduh Daftar Pertemuan (PDF)",
        joinZoom: "Gabung Zoom",
        specialMeeting:
          "Tidak ada jadwal yang cocok? Pertemuan khusus dapat diatur—hubungi nomor bantuan kami kapan saja.",
      },
      footer: {
        copyright:
          "Sebagian teks di situs ini dilindungi Hak Cipta © oleh The A.A. Grapevine, Inc. & A.A. World Services, Inc.",
        tradition:
          "Satu-satunya syarat keanggotaan A.A. adalah keinginan untuk berhenti minum. Tidak ada iuran atau biaya.",
      },
    };
  }

  return {
    siteTitle: "Alcoholics Anonymous Indonesia",
    tagline: "One Day at a Time — Recovery Support in Jakarta & Across Indonesia",
    nav: {
      home: "Home",
      meetings: "Meetings",
      contact: "Contact & Helpline",
      resources: "A.A. Resources",
      alAnon: "Al-Anon",
      loners: "Loners",
      community: "Members' Community",
      manage: "Manage Meetings",
      login: "Member Login",
      switchAccount: "Switch Account",
      signOut: "Sign Out",
    },
    hero: {
      badge: "Free • Anonymous • Open to Anyone with a Desire to Stop Drinking",
      title: "Struggling with Alcohol? You Are Not Alone.",
      subtitle:
        "Alcoholics Anonymous Jakarta & Indonesia welcomes residents and visitors from around the world—both newcomers and members with long-term sobriety. Find an in-person or Zoom meeting in seconds, no sign-up required.",
      findMeeting: "Find a Meeting",
      callNow: "Call Someone Now",
      nextMeetingLabel: "Next Upcoming Meeting",
    },
    common: {
      openMeeting: "Open Meeting",
      closedMeeting: "Closed Meeting",
      zoomMeeting: "Online via Zoom",
      inPerson: "In-Person",
      hybrid: "Hybrid",
      paused: "Temporarily Paused",
      openInGoogleMaps: "Open in Google Maps",
      downloadPdf: "Download Meetings List (PDF)",
      joinZoom: "Join Zoom Meeting",
      specialMeeting:
        "No meeting time fits your schedule? Special meetings can be arranged—please call our contacts anytime.",
    },
    footer: {
      copyright:
        "Some text on this website is Copyright © by The A.A. Grapevine, Inc. & A.A. World Services, Inc.",
      tradition:
        "The only requirement for A.A. membership is a desire to stop drinking. There are no dues or fees.",
    },
  };
}
