import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted">The link may be outdated, or the page was moved.</p>
      <Link href="/dashboard" className="btn btn-primary justify-self-start">Go to dashboard</Link>
    </main>
  );
}
