"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

type Select = { name: string; label: string; options: { value: string; label: string }[] };

/** Filters live in the URL, so a filtered view can be shared, reloaded and undone with Back. */
export function Filters({ placeholder, selects }: { placeholder: string; selects: Select[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(name: string, value: string) {
    clearTimeout(timer.current);
    // Read the live URL and search box: a debounced call may fire after another filter changed.
    const next = new URLSearchParams(window.location.search);
    const q = input.current?.value.trim();
    if (q) next.set("q", q);
    else next.delete("q");
    if (name !== "q") {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    next.delete("page");
    startTransition(() => router.replace(`${path}?${next}`, { scroll: false }));
  }

  function clear() {
    clearTimeout(timer.current);
    if (input.current) input.current.value = "";
    startTransition(() => router.replace(path, { scroll: false }));
  }

  const active = ["q", ...selects.map((s) => s.name)].some((n) => params.get(n));

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" aria-busy={pending}>
      <div className="relative w-full sm:w-56">
        <Search size={16} className="pointer-events-none absolute top-3 left-3 text-muted" aria-hidden />
        <input
          ref={input}
          type="search"
          className="field pl-9"
          placeholder={placeholder}
          aria-label={placeholder}
          defaultValue={params.get("q") ?? ""}
          onChange={(e) => {
            const { value } = e.target;
            clearTimeout(timer.current);
            timer.current = setTimeout(() => apply("q", value), 300);
          }}
        />
      </div>
      {selects.map((s) => (
        <select
          key={s.name}
          aria-label={s.label}
          className="field min-w-[calc(50%-0.25rem)] flex-1 sm:w-auto sm:max-w-44 sm:min-w-0 sm:flex-none"
          value={params.get(s.name) ?? ""}
          onChange={(e) => apply(s.name, e.target.value)}
        >
          <option value="">{s.label}</option>
          {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ))}
      {active && <button type="button" className="btn px-2 text-accent hover:underline" onClick={clear}>Clear</button>}
    </div>
  );
}
