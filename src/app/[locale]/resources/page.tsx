import { normalizeLocale } from "@/lib/i18n";
import { ArrowUpRight } from "@/components/Icons";

export default async function ResourcesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);

  const links = [
    {
      title: "This Is A.A. (An Introduction)",
      url: "https://www.aa.org/this-is-aa",
      desc: "Official overview of the A.A. recovery program.",
    },
    {
      title: "Frequently Asked Questions About A.A. (44 Questions)",
      url: "https://www.aa.org/frequently-asked-questions-about-aa",
      desc: "Common questions answered for newcomers and professionals.",
    },
    {
      title: "Is A.A. for You? (12 Questions)",
      url: "https://www.aa.org/is-aa-for-you",
      desc: "Twelve questions only you can answer.",
    },
    {
      title: "Alcoholics Anonymous (The Big Book Online)",
      url: "https://www.aa.org/the-big-book",
      desc: "Read the basic text of Alcoholics Anonymous online.",
    },
    {
      title: "Twelve Steps and Twelve Traditions",
      url: "https://www.aa.org/twelve-steps-twelve-traditions",
      desc: "Essays on the principles of recovery and fellowship unity.",
    },
    {
      title: "A.A. Grapevine",
      url: "https://www.aagrapevine.org",
      desc: "The international journal of Alcoholics Anonymous.",
    },
    {
      title: "Official A.A. World Services (aa.org)",
      url: "https://www.aa.org",
      desc: "Worldwide General Service Office resources.",
    },
  ];

  const doesNotDo =
    locale === "id"
      ? [
          "Tidak memberikan motivasi awal bagi pecandu alkohol untuk pulih",
          "Tidak merekrut anggota",
          "Tidak menyimpan catatan kehadiran atau riwayat kasus",
          "Tidak membuat diagnosis medis atau psikologis",
          "Tidak menyediakan layanan detoksifikasi, rawat inap, atau obat-obatan",
          "Tidak menyelenggarakan layanan keagamaan",
          "Tidak menerima bayaran atas layanannya maupun sumbangan dari luar A.A.",
        ]
      : [
          "Furnish initial motivation for alcoholics to recover",
          "Solicit members or keep attendance records or case histories",
          "Follow up or try to control its members",
          "Make medical or psychological diagnoses or prognoses",
          "Provide detox, nursing services, hospitalization, or medication",
          "Offer religious services or host/sponsor retreats",
          "Accept money for its services or contributions from non-A.A. sources",
        ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1f1f1f]">
          {locale === "id" ? "Informasi & Literatur A.A." : "A.A. Resources & Literature"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#444746]">
          {locale === "id"
            ? "Tautan resmi ke literatur A.A. dan penjelasan mengenai apa yang dilakukan dan tidak dilakukan oleh Alcoholics Anonymous."
            : "Official A.A. literature links and clear information on what Alcoholics Anonymous is, does, and does not do."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((item) => (
          <a
            key={item.title}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="group rounded-3xl border border-slate-200/80 bg-white p-5 transition hover:border-[#0b57d0]/40 hover:bg-[#f0f4f9]/40"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0b57d0]">{item.title}</h2>
              <ArrowUpRight strokeWidth={1.75} className="h-4 w-4 shrink-0 text-[#444746]" />
            </div>
            <p className="mt-1.5 text-xs text-[#444746]">{item.desc}</p>
          </a>
        ))}
      </div>

      <section
        id="more-about-aa"
        className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <h2 className="text-2xl font-bold text-slate-900">
          {locale === "id" ? "Tentang Alcoholics Anonymous" : "Information on Alcoholics Anonymous"}
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          {locale === "id"
            ? "Alcoholics Anonymous adalah persekutuan internasional pria dan wanita yang pernah memiliki masalah dengan minuman keras. A.A. bersifat non-profesional, swadaya, multirasial, apolitis, dan terbuka bagi siapa saja yang ingin melakukan sesuatu terhadap masalah minumnya."
            : "Alcoholics Anonymous is an international fellowship of men and women who have had a drinking problem. It is nonprofessional, self-supporting, multiracial, apolitical, and available almost everywhere. There are no age or education requirements. Membership is open to anyone who wants to do something about his or her drinking problem."}
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-5">
            <h3 className="text-sm font-bold text-slate-900">
              {locale === "id"
                ? "Fokus Tunggal (Singleness of Purpose)"
                : "Singleness of Purpose"}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {locale === "id"
                ? "Pertemuan terbuka A.A. dapat dihadiri oleh siapa saja. Pertemuan tertutup ditujukan khusus bagi mereka yang memiliki masalah minum. Fokus tunggal pada alkoholisme membantu anggota tetap terpusat pada pemulihan dari alkohol."
                : "Anyone may attend open A.A. meetings, while closed meetings are for alcoholics or anyone who may have a drinking problem. Keeping alcoholism relentlessly in the foreground is central to A.A.'s Fifth Tradition."}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-5">
            <h3 className="text-sm font-bold text-slate-900">
              {locale === "id" ? "Apa yang TIDAK Dilakukan A.A." : "What A.A. Does Not Do"}
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
              {doesNotDo.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
