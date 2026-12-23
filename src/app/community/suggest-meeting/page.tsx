import { redirect } from "next/navigation";

export default function SuggestMeetingRedirectPage() {
  redirect("/community/my-listings");
}
