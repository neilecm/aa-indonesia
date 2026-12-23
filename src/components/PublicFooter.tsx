import Link from "next/link";
import { getDictionaries, type Locale } from "@/lib/i18n";

export function PublicFooter({ locale }: { locale: Locale }) {
  const t = getDictionaries(locale);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-600">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="font-semibold text-slate-900">
              Alcoholics Anonymous Indonesia — One Day at a Time
            </p>
            <p className="mt-1 text-xs text-slate-500">{t.footer.tradition}</p>
            <p className="mt-1 text-xs text-slate-500">{t.footer.copyright}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <Link href={`/${locale}/meetings`} className="hover:text-blue-700">
              {t.nav.meetings}
            </Link>
            <Link href={`/${locale}/contact`} className="hover:text-blue-700">
              {t.nav.contact}
            </Link>
            <Link href={`/${locale}/resources`} className="hover:text-blue-700">
              {t.nav.resources}
            </Link>
            <a
              href="https://www.aabali.org"
              target="_blank"
              rel="noreferrer"
              className="hover:text-blue-700"
            >
              AA Bali (aabali.org)
            </a>
            <a
              href="https://www.aa.org"
              target="_blank"
              rel="noreferrer"
              className="hover:text-blue-700"
            >
              A.A. World Services (aa.org)
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
