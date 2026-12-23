export const apiEnabled = process.env.NEXT_PUBLIC_DOCS_API === "1";

export class SessionExpired extends Error {}

export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid object");
  return Object.fromEntries(Object.entries(value));
}

export function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("Invalid list");
  return value;
}

export function string(value: unknown) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Invalid text");
  return value;
}

export function numericId(value: unknown) {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value === "string" && /^[1-9]\d{0,18}$/.test(value)) return value;
  throw new Error("Invalid ID");
}

export async function graphql(query: string, variables: Record<string, unknown> = {}, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch("/graphql", {
    method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (response.status === 401 || response.status === 403) throw new SessionExpired();
  if (!response.ok) throw new Error("Request failed");
  const payload = record(await response.json());
  if (payload.errors && list(payload.errors).length) throw new Error("GraphQL operation failed");
  return record(payload.data);
}
