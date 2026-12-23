import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { normalizeLocale } from "@/lib/i18n";
import { publicListingWhere } from "@/lib/listings";
import { ContactForm } from "@/components/ContactForm";
import { WhatsAppLink } from "@/components/Icons";
import { CountryFlag, LanguagePills } from "@/components/CountryFlag";
import { ReportListingButton } from "@/components/ReportListingButton";

export const dynamic = "force-dynamic";

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ region?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const { region } = await searchParams;
  const locale = normalizeLocale(rawLocale);
  const viewer = await getApprovedUser();

  const contacts = await prisma.helplineContact.findMany({
    where: publicListingWhere(),
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const grouped = contacts.reduce<Record<string, typeof contacts>>((acc, c) => {
    acc[c.region] = acc[c.region] || [];
    acc[c.region].push(c);
    return acc;
  }, {});

  const regionTitles: Record<string, string> = {
    jakarta: "Jakarta & Tangerang",
    surabaya: "Surabaya",
    loners: locale === "id" ? "Anggota Perorangan (Loners)" : "Loners (Outside Main Cities)",
    "al-anon": "Al-Anon Family Groups",
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1f1f1f]">
            {locale === "id" ? "Kontak & Bantuan WhatsApp" : "Contact & WhatsApp Helpline"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#444746]">
            {locale === "id"
              ? "Klik nomor WhatsApp di bawah ini untuk langsung terhubung via WhatsApp Web atau aplikasi WhatsApp."
              : "Click any phone number below to message a member directly on WhatsApp Web or mobile."}
          </p>
        </div>
        <Link
          href={viewer ? "/community/my-listings" : "/community/login"}
          className="rounded-full bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
        >
          {viewer
            ? locale === "id" ? "Kelola Kontak Saya" : "Add / Manage My Contact"
            : locale === "id" ? "Masuk untuk Menambah Kontak" : "Sign in to Add a Contact"}
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(grouped).map(([reg, list]) => (
          <div key={reg} className="rounded-3xl border border-slate-200/80 bg-white p-6">
            <h2 className="text-base font-semibold text-[#0b57d0]">
              {regionTitles[reg] || reg.toUpperCase()}
            </h2>
            <ul className="mt-4 space-y-3">
              {list.map((c) => {
                const canSeePhone = Boolean(viewer) || c.showPhonePublic;
                const canSeeEmail = Boolean(viewer) || c.showEmailPublic;
                return (
                  <li
                    key={c.id}
                    className="space-y-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#1f1f1f]">
                          <CountryFlag code={c.countryCode} />
                          <span>{c.firstName}</span>
                          {c.audience !== "GENERAL" && (
                            <span className="rounded-full bg-[#f0f4f9] px-2.5 py-0.5 text-[11px] font-medium text-[#444746]">
                              {c.audience === "MEN"
                                ? locale === "id" ? "Pria" : "Men"
                                : locale === "id" ? "Wanita" : "Women"}
                            </span>
                          )}
                          {c.isVerified && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              {locale === "id" ? "Terverifikasi" : "Verified"}
                            </span>
                          )}
                        </div>
                        <div className="mt-1">
                          <LanguagePills languages={c.languages} />
                        </div>
                        {(c.locationName || (c.lat != null && c.lng != null)) && (
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#444746]">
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
                        {c.notes && (
                          <div className="text-xs text-[#444746]">
                            {locale === "id" ? c.notesId || c.notes : c.notes}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {c.phone && (
                          canSeePhone ? (
                            <WhatsAppLink phone={c.phone} />
                          ) : (
                            <Link
                              href="/community/login"
                              className="rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#0b57d0] hover:bg-slate-200"
                            >
                              {locale === "id" ? "Khusus anggota" : "Members only"}
                            </Link>
                          )
                        )}
                        {c.email && (
                          canSeeEmail ? (
                            <a
                              href={`mailto:${c.email}`}
                              className="rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#444746] hover:bg-slate-200"
                            >
                              Email
                            </a>
                          ) : (
                            <Link
                              href="/community/login"
                              className="rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#0b57d0] hover:bg-slate-200"
                            >
                              {locale === "id" ? "Email khusus anggota" : "Email: Members only"}
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                    <div>
                      <ReportListingButton targetType="CONTACT" targetId={c.id} locale={locale} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <ContactForm locale={locale} defaultRegion={region || "jakarta"} />
    </div>
  );
}
