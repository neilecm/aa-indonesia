import Link from "next/link";
import { redirect } from "next/navigation";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeMemberProfile } from "@/lib/privacy";
import { WhatsAppIcon } from "@/components/Icons";
import { MemberAvatar } from "@/components/MemberAvatar";
import { CountryFlag, LanguagePills } from "@/components/CountryFlag";

export const dynamic = "force-dynamic";

export default async function MembersDirectoryPage() {
  const viewer = await getApprovedUser();
  if (!viewer) redirect("/community/login");

  const users = await prisma.user.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
  });

  const visible = users
    .map((u) => sanitizeMemberProfile(u, viewer, { forDirectory: true }))
    .filter((m): m is NonNullable<typeof m> => m !== null);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
        <h1 className="text-xl font-semibold text-[#1f1f1f]">Fellowship Directory</h1>
        <p className="mt-1 text-xs text-[#444746]">
          Members with Ghost Mode enabled are hidden here. Only fields a member explicitly chose to
          share are visible.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((m) => (
          <Link
            key={m.id}
            href={`/community/members/${m.id}`}
            className="rounded-3xl border border-slate-200/80 bg-white p-5 transition hover:border-[#0b57d0]/40 hover:bg-[#f0f4f9]/40"
          >
            <div className="flex items-center gap-3">
              <MemberAvatar displayName={m.displayName} avatarUrl={m.avatarUrl} size="md" />
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#1f1f1f]">
                  <CountryFlag code={m.countryCode} />
                  <span>{m.displayName}</span>
                </h2>
                {m.homeGroup && <p className="text-xs text-[#444746]">{m.homeGroup}</p>}
              </div>
            </div>
            {m.bio && <p className="mt-2.5 line-clamp-2 text-xs text-[#444746]">{m.bio}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {m.available12Step && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-800">
                  12th-Step Available
                </span>
              )}
              {m.whatsapp && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-800">
                  <WhatsAppIcon className="h-3 w-3 text-emerald-600" />
                  <span>WhatsApp</span>
                </span>
              )}
              <LanguagePills languages={m.languages} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
