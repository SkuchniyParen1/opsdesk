import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, Circle, CircleDashed, CircleDot, CircleSlash } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LABELS, type CustomerStatus, type TaskPriority, type TaskStatus } from "@/lib/constants";
import { hrefWith, type RawParams } from "@/lib/url";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex min-h-10 flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

const STATUS_STYLE = {
  lead: [CircleDashed, "bg-[#fff3d6] text-[#7a5200]"],
  active: [Check, "bg-[#e0f5e4] text-[#006c10]"],
  inactive: [CircleSlash, "bg-[#eceef1] text-[#5b6676]"],
  todo: [Circle, "bg-[#eceef1] text-[#465060]"],
  in_progress: [CircleDot, "bg-accent-soft text-accent-deep"],
  done: [Check, "bg-[#e0f5e4] text-[#006c10]"],
} as const;

export function StatusBadge({ status }: { status: CustomerStatus | TaskStatus }) {
  const [Icon, style] = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${style}`}>
      <Icon size={12} aria-hidden /> {LABELS[status]}
    </span>
  );
}

export function Priority({ value }: { value: TaskPriority }) {
  return <span className={value === "high" ? "font-medium text-danger" : value === "low" ? "text-muted" : ""}>{LABELS[value]}</span>;
}

type SortProps = { label: string; field: string; sort: string; order: string; path: string; params: RawParams; className?: string };

export function SortHeader({ label, field, sort, order, path, params, className = "" }: SortProps) {
  const current = sort === field;
  const next = current && order === "asc" ? "desc" : "asc";
  const Icon = order === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={`th ${className}`} aria-sort={current ? (order === "asc" ? "ascending" : "descending") : undefined}>
      <Link href={hrefWith(path, params, { sort: field, order: next, page: undefined })} scroll={false} className="inline-flex items-center gap-1 hover:text-ink">
        {label}
        {current && <Icon size={12} aria-hidden />}
      </Link>
    </th>
  );
}

export function Pagination({ total, page, pageSize, path, params }: { total: number; page: number; pageSize: number; path: string; params: RawParams }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const link = (target: number, label: string, icon: ReactNode) =>
    target < 1 || target > pages ? (
      <span className="icon-btn pointer-events-none opacity-35" aria-hidden>{icon}</span>
    ) : (
      <Link className="icon-btn" aria-label={label} scroll={false} href={hrefWith(path, params, { page: String(target) })}>{icon}</Link>
    );
  return (
    <div className="flex items-center justify-between border-t border-line px-4 py-2 text-sm text-muted tabular-nums">
      <span>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-1">
        {link(page - 1, "Previous page", <ChevronLeft size={18} />)}
        <span>{page} / {pages}</span>
        {link(page + 1, "Next page", <ChevronRight size={18} />)}
      </div>
    </div>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}
