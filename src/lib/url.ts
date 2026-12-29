export type RawParams = Record<string, string | string[] | undefined>;

/** Repeated params (?q=a&q=b) arrive as arrays; keep the first value. */
export const flat = (params: RawParams) =>
  Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));

export function hrefWith(path: string, current: RawParams, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...flat(current), ...changes })) if (v) next.set(k, v);
  const qs = next.toString();
  return qs ? `${path}?${qs}` : path;
}
