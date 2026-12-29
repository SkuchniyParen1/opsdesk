const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dayYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const formatDay = (d: string | Date) => day.format(new Date(d));
export const formatDate = (d: string | Date) => dayYear.format(new Date(d));
export const formatMonth = (key: string) => month.format(new Date(`${key}-01`));
export const formatMoney = (n: number) => usd.format(n);
