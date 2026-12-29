export class RequestError extends Error {
  constructor(
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** JSON request to this app's own REST API. */
export async function api(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError("No connection to the server. Check your network and try again.");
  }
  // Session expired: a full page load also drops cached screens.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401 && !path.startsWith("/auth/")) window.location.assign("/login");
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new RequestError(data?.error ?? "Something went wrong", data?.fields);
  return data;
}
