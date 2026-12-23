import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { normalizeLocale } from "@/lib/i18n";
import { publicListingWhere } from "@/lib/listings";
import { MeetingsExplorer } from "@/components/MeetingsExplorer";
import { WhatsAppLink } from "@/components/Icons";
import { CountryFlag, LanguagePills } from "@/components/CountryFlag";
import { ReportListingButton } from "@/components/ReportListingButton";

export const dynamic = "force-dynamic";

export default async function AlAnonPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const viewer = await getApprovedUser();

  const meetings = await prisma.meeting.findMany({
    where: publicListingWhere(),
    orderBy: [{ dayOfWeek: "asc" }, { time24: "asc" }],
  });

  const contacts = await prisma.helplineContact.findMany({
    where: { ...publicListingWhere(), region: "al-anon" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1f1f1f]">
          Al-Anon Family Groups Indonesia
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#444746]">
          {locale === "id"
            ? "Alcoholics Anonymous mengakui hubungan khusus dengan Al-Anon Family Groups, sebuah persekutuan terpisah namun serupa yang membantu keluarga dan kerabat dari pecandu alkohol di mana saja."
            : "Alcoholics Anonymous recognizes the special relationship which it enjoys with Al-Anon Family Groups, a separate but similar fellowship, and recognizes the great contribution Al-Anon has made in assisting the families of alcoholics everywhere."}
        </p>

        {contacts.length > 0 && (
          <div className="mt-5 rounded-2xl bg-[#f0f4f9] p-4">
            <h2 className="text-sm font-semibold text-[#1f1f1f]">
              {locale === "id" ? "Kontak Al-Anon" : "Al-Anon Contact"}
            </h2>
            {contacts.map((c) => {
              const canSeePhone = Boolean(viewer) || c.showPhonePublic;
              const canSeeEmail = Boolean(viewer) || c.showEmailPublic;
              return (
                <div key={c.id} className="mt-2 space-y-1.5 border-b border-slate-200/60 pb-2 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[#1f1f1f]">
                    <CountryFlag code={c.countryCode} />
                    <strong>{c.firstName}</strong>
                    <LanguagePills languages={c.languages} />
                    {c.phone && (
                      canSeePhone ? (
                        <WhatsAppLink phone={c.phone} />
                      ) : (
                        <Link href="/community/login" className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#0b57d0]">
                          {locale === "id" ? "Khusus anggota" : "Members only"}
                        </Link>
                      )
                    )}
                    {c.email && (
                      canSeeEmail ? (
                        <a
                          href={`mailto:${c.email}`}
                          className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#444746] hover:bg-slate-100"
                        >
                          {c.email}
                        </a>
                      ) : (
                        <Link href="/community/login" className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#0b57d0]">
                          {locale === "id" ? "Email khusus anggota" : "Email: Members only"}
                        </Link>
                      )
                    )}
                  </div>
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
        )}
      </div>

      <MeetingsExplorer meetings={meetings} locale={locale} initialCity="al-anon" />
    </div>
  );
}
