"use client";

import { useRouter } from "next/navigation";
import { Field, FormError, useSubmit } from "@/components/dialog";
import { api } from "@/lib/client";

export function LoginForm({ demo }: { demo: boolean }) {
  const router = useRouter();
  const enter = () => {
    router.replace("/dashboard");
    router.refresh();
  };
  const form = useSubmit(async (values) => {
    await api("/auth/login", "POST", values);
    enter();
  });
  const demoForm = useSubmit(async ({ role }) => {
    await api("/auth/demo", "POST", { role });
    enter();
  });

  return (
    <div className="grid gap-6">
      {demo && (
        <section className="grid gap-3 rounded-lg bg-accent-soft p-4">
          <h2 className="text-sm font-medium">Try the demo, no account needed</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["admin", "member"] as const).map((role) => (
              <form key={role} onSubmit={demoForm.onSubmit}>
                <input type="hidden" name="role" value={role} />
                <button className={`btn w-full px-2 ${role === "admin" ? "btn-primary" : "btn-secondary"}`} disabled={demoForm.pending}>
                  {role === "admin" ? "Enter as admin" : "Enter as member"}
                </button>
              </form>
            ))}
          </div>
          <FormError error={demoForm.error} />
        </section>
      )}
      <form onSubmit={form.onSubmit} className="grid gap-4">
        <Field label="Email" error={form.error?.fields.email}>
          <input className="field" name="email" type="email" autoComplete="username" required />
        </Field>
        <Field label="Password" error={form.error?.fields.password}>
          <input className="field" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <FormError error={form.error} />
        <button className={`btn ${demo ? "btn-secondary" : "btn-primary"}`} disabled={form.pending}>
          {form.pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
