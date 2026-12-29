import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerActions, NewCustomer } from "./customer-forms";
import { Filters } from "@/components/filters";
import { Empty, PageHeader, Pagination, SortHeader, StatusBadge } from "@/components/ui";
import { CUSTOMER_STATUSES, LABELS } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";
import { listCustomers } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { flat, hrefWith } from "@/lib/url";
import { customerList } from "@/lib/validation";

export const metadata: Metadata = { title: "Customers" };
const PATH = "/customers";

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  const user = await requireUser();
  const params = await searchParams;
  const query = customerList.parse(flat(params));
  const { data, total, page, pageSize } = await listCustomers(query);
  // Deleting the last row of the last page would otherwise leave an empty page.
  if (!data.length && total) redirect(hrefWith(PATH, params, { page: String(Math.ceil(total / pageSize)) }));
  const sort = { sort: query.sort, order: query.order, path: PATH, params };

  return (
    <>
      <PageHeader title="Customers"><NewCustomer /></PageHeader>
      <Filters
        placeholder="Search customers"
        selects={[{ name: "status", label: "All statuses", options: CUSTOMER_STATUSES.map((s) => ({ value: s, label: LABELS[s] })) }]}
      />
      <div className="card overflow-hidden">
        {data.length === 0 ? (
          <Empty title="No customers found" text="Change the filters or add a new customer." />
        ) : (
          <>
            <table className="w-full table-fixed text-sm">
              <thead className="border-b border-line">
                <tr>
                  <SortHeader label="Company" field="company" {...sort} />
                  <SortHeader label="Contact" field="name" className="hidden md:table-cell" {...sort} />
                  <th className="th w-28 px-2 sm:w-32 sm:px-4">Status</th>
                  <SortHeader label="Monthly" field="monthlyValue" className="hidden w-28 text-right sm:table-cell" {...sort} />
                  <SortHeader label="Added" field="createdAt" className="hidden w-32 lg:table-cell" {...sort} />
                  <th className="th w-24"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map((c) => (
                  <tr key={c.id} className="hover:bg-paper/60">
                    <td className="td">
                      <Link href={`/tasks?customerId=${c.id}`} title={`Tasks for ${c.company}`} className="line-clamp-2 font-medium sm:line-clamp-1 hover:underline">{c.company}</Link>
                      <span className="block truncate text-muted md:hidden">{c.name}</span>
                    </td>
                    <td className="td hidden md:table-cell">
                      <span className="block truncate">{c.name}</span>
                      <a href={`mailto:${c.email}`} className="block truncate text-muted hover:underline">{c.email}</a>
                    </td>
                    <td className="td px-2 sm:px-4"><StatusBadge status={c.status} /></td>
                    <td className="td hidden text-right tabular-nums sm:table-cell">{c.monthlyValue ? formatMoney(c.monthlyValue) : "–"}</td>
                    <td className="td hidden text-muted lg:table-cell">{formatDate(c.createdAt)}</td>
                    <td className="td px-2"><CustomerActions customer={c} canDelete={user.role === "admin"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination total={total} page={page} pageSize={pageSize} path={PATH} params={params} />
          </>
        )}
      </div>
    </>
  );
}
