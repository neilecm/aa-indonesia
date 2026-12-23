import { getCurrentUser } from "@/lib/auth";
import { OrkutNav } from "@/components/OrkutNav";

export const dynamic = "force-dynamic";

export default async function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#d4e4f7]/55">
      <OrkutNav displayName={user.displayName} role={user.role} />
      <main className="mx-auto w-full max-w-6xl min-w-0 px-3.5 py-4 sm:px-4 sm:py-6">
        {children}
      </main>
    </div>
  );
}
