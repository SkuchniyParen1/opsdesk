import { LayoutGrid } from "lucide-react";
import { LogoutButton, ResetDemo } from "@/components/account";
import { Nav } from "@/components/nav";
import { isDemo } from "@/db";
import { LABELS } from "@/lib/constants";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  return (
    <div className="md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="flex items-center justify-between bg-ink text-white md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:justify-start">
        <div className="flex items-center gap-2 px-4 py-3 font-semibold md:px-6 md:py-6">
          <LayoutGrid size={18} aria-hidden /> OpsDesk
        </div>
        <Nav isAdmin={isAdmin} />
        <div className="flex items-center gap-3 px-3 md:mt-auto md:justify-between md:border-t md:border-white/12 md:py-4 md:pl-6">
          <div className="min-w-0 text-right text-sm md:text-left">
            <p className="truncate font-medium">{user.name}</p>
            <p className="text-xs text-white/70">{LABELS[user.role]}</p>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24 md:px-8 md:py-8">
        {isDemo() && (
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md bg-accent-soft px-4 py-2.5 text-sm">
            <span>This is a demo with sample data. Feel free to change anything.</span>
            {isAdmin && <ResetDemo />}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
