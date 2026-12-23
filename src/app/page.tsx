import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const hdrs = await headers();
  const acceptLang = hdrs.get("accept-language")?.toLowerCase() ?? "";
  if (acceptLang.startsWith("id")) {
    redirect("/id");
  }
  redirect("/en");
}
