import { notFound } from "next/navigation";
import { getApprovedUser } from "@/lib/auth";
import { PublicNav } from "@/components/PublicNav";
import { PublicFooter } from "@/components/PublicFooter";
import type { Locale } from "@/lib/i18n";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "id") {
    notFound();
  }
  const typedLocale = locale as Locale;
  const user = await getApprovedUser();

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav
        locale={typedLocale}
        isLoggedIn={Boolean(user)}
        canManage={user?.role === "ADMIN" || user?.role === "SECRETARY"}
      />
      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-3.5 py-5 sm:px-4 sm:py-8">
        {children}
      </main>
      <PublicFooter locale={typedLocale} />
    </div>
  );
}
