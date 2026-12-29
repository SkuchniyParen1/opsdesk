import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { isDemo } from "@/db";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-sm content-center px-5 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in to OpsDesk</h1>
      <p className="mt-1 mb-6 text-muted">Customers, tasks and analytics in one place.</p>
      <LoginForm demo={isDemo()} />
    </main>
  );
}
