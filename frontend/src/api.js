export async function request(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const response = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("Could not obtain request protection. Check the backend.");
    const csrf = await response.json();
    headers.set(csrf.headerName, csrf.token);
  }
  if (options.signal?.aborted) throw new DOMException("Request cancelled", "AbortError");
  return fetch(path, { ...options, headers, credentials: "same-origin", cache: "no-store" });
}
export function accountClient(account, signal, onExpired) {
  return async (path, options = {}) => {
    if (signal.aborted) throw new DOMException("Session ended", "AbortError");
    const headers = new Headers(options.headers);
    headers.set("X-Account-Id", String(account.id));
    const response = await request(path, { ...options, headers, signal });
    if (response.status === 401 && !signal.aborted) onExpired();
    return response;
  };
}
