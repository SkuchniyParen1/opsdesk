"use client";

import { LogOut, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export function LogoutButton() {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex size-9 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
      aria-label={failed ? "Sign out failed, try again" : "Sign out"}
      title={failed ? "Sign out failed, try again" : "Sign out"}
      onClick={async () => {
        try {
          await api("/auth/logout", "POST");
          // Full page load drops every cached screen of the previous user.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/login");
        } catch {
          setFailed(true);
        }
      }}
    >
      <LogOut size={18} />
    </button>
  );
}

export function ResetDemo() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <button
      type="button"
      disabled={state === "busy"}
      className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline disabled:opacity-60"
      onClick={async () => {
        setState("busy");
        try {
          await api("/demo/reset", "POST");
          setState("idle");
          router.refresh();
        } catch {
          setState("failed");
        }
      }}
    >
      <RotateCcw size={14} aria-hidden />
      {state === "busy" ? "Resetting…" : state === "failed" ? "Reset failed, try again" : "Reset demo data"}
    </button>
  );
}
