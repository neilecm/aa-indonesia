import { cookies } from "next/headers";
import { LOCALE_COOKIE, type AppLocale } from "./community-i18n";

export async function getServerLocale(): Promise<AppLocale> {
  const store = await cookies();
  const val = store.get(LOCALE_COOKIE)?.value;
  return val === "id" ? "id" : "en";
}
