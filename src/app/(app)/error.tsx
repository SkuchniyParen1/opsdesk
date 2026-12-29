"use client";

export default function ErrorPage() {
  return (
    <div className="card grid justify-items-start gap-3 p-6">
      <h1 className="text-lg font-semibold">This page could not be loaded</h1>
      <p className="text-sm text-muted">Your data is safe. Reload the page to try again.</p>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
    </div>
  );
}
