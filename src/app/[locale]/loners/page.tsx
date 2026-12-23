import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { normalizeLocale } from "@/lib/i18n";
import { publicListingWhere } from "@/lib/listings";
import { ArrowUpRight, WhatsAppLink } from "@/components/Icons";
import { CountryFlag, LanguagePills } from "@/components/CountryFlag";
import { ReportListingButton } from "@/components/ReportListingButton";

export const dynamic = "force-dynamic";

export default async function LonersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const viewer = await getApprovedUser();

  const lonerContacts = await prisma.helplineContact.findMany({
    where: { ...publicListingWhere(), region: "loners" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1f1f1f]">
          {locale === "id"
            ? "Anggota Perorangan (Loners) & Pelancong"
            : "A.A. Loners & Internationalists in Indonesia"}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#444746]">
          {locale === "id"
            ? "Di banyak wilayah Indonesia, komunitas A.A. masih kecil sehingga belum memiliki pertemuan rutin terjadwal. Kami menyebut anggota di wilayah tersebut sebagai Loners. Jika Anda tinggal atau sedang bepergian ke wilayah tersebut dan ingin bertemu, hubungi kontak lokal kami melalui WhatsApp untuk mengatur pertemuan sesuai jadwal Anda."
            : "Alcoholics Anonymous welcomes all visitors from Indonesia and around the world. In many areas of Indonesia, the A.A. Fellowship is small and does not have enough members to hold regularly scheduled meetings. We call members in these areas Loners."}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#444746]">
          {locale === "id"
            ? "Anda juga dapat terhubung dengan Layanan Korespondensi Loners-Internationalists melalui G.S.O. New York di aa.org."
            : "If you are traveling into a Loner's area or live outside Jakarta, Bali, or Surabaya and need help with drinking, reach out directly—whether you are a newcomer or an old-timer, sharing experience, strength, and hope makes a difference."}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="https://www.aa.org/loners-internationalists"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
          >
            <span>A.A. GSO Loners-Internationalists Service</span>
            <ArrowUpRight strokeWidth={1.75} className="h-3.5 w-3.5" />
          </a>
          <Link
            href={`/${locale}/contact?region=loners`}
            className="rounded-full bg-[#f0f4f9] px-4 py-2 text-xs font-semibold text-[#1f1f1f] hover:bg-slate-200"
          >
            {locale === "id" ? "Kirim Pesan Kontak" : "Send Contact Form"}
          </Link>
          <Link
            href={viewer ? "/community/my-listings" : "/community/login"}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0b57d0] hover:bg-[#f0f4f9]"
          >
            {viewer
              ? locale === "id" ? "Tambah Kontak Loner Saya" : "Add My Loner Contact"
              : locale === "id" ? "Masuk untuk Menambah Kontak" : "Sign in to Add Loner Contact"}
          </Link>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#1f1f1f]">
          {locale === "id" ? "Kontak Loner Lokal" : "Local Loner Contacts"}
        </h2>
        <div className="mt-3 space-y-3">
          {lonerContacts.map((c) => {
            const canSeePhone = Boolean(viewer) || c.showPhonePublic;
            return (
              <div key={c.id} className="space-y-1.5 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CountryFlag code={c.countryCode} />
                    <strong className="font-semibold text-[#1f1f1f]">{c.firstName}</strong>
                    <LanguagePills languages={c.languages} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {c.phone && (
                      canSeePhone ? (
                        <WhatsAppLink phone={c.phone} />
                      ) : (
                        <Link
                          href="/community/login"
                          className="rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#0b57d0]"
                        >
                          {locale === "id" ? "Khusus anggota" : "Members only"}
                        </Link>
                      )
                    )}
                    {c.email && (Boolean(viewer) || c.showEmailPublic) && (
                      <a
                        href={`mailto:${c.email}`}
                        className="rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#444746] hover:bg-slate-200"
                      >
                        Email
                      </a>
                    )}
                  </div>
                </div>
                {(c.locationName || (c.lat != null && c.lng != null)) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#444746]">
                    {c.locationName && <span className="font-medium text-[#1f1f1f]">{c.locationName}</span>}
                    {c.lat != null && c.lng != null && (
                      <a
                        href={`https://maps.google.com/?q=${c.lat},${c.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#0b57d0] hover:underline"
                      >
                        {locale === "id" ? "Buka di Google Maps" : "Open in Google Maps"}
                      </a>
                    )}
                  </div>
                )}
                {(c.notes || c.notesId) && (
                  <p className="text-xs text-[#444746]">
                    {locale === "id" ? c.notesId || c.notes : c.notes}
                  </p>
                )}
                <ReportListingButton targetType="CONTACT" targetId={c.id} locale={locale} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
