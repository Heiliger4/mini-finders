import { showPlanLimit } from "@/components/billing/PlanLimitDialog";
import { getServerApiBase } from "@/lib/url";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const baseUrl = typeof window === "undefined" ? getServerApiBase() : "/api";
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as {
        message?: string | string[];
        error?: string;
        code?: string;
      };
      const message = Array.isArray(body.message) ? body.message.join(" ") : body.message;
      // Any 401 means this browser is no longer signed in (expired, signed out in another
      // tab, cookie removed). The auth provider re-checks and sends the person to sign in.
      if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/me") && !path.startsWith("/auth")) {
        window.dispatchEvent(new Event("app:unauthorized"));
      }
      if (body.code === "plan_limit" && typeof window !== "undefined") {
        showPlanLimit(message || "You've reached the limit of your current plan.");
      }
      throw new ApiError(res.status, message || body.error || res.statusText);
    }
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  } catch (err) {
    if (typeof window !== "undefined" && (!navigator.onLine || err instanceof TypeError)) {
      window.dispatchEvent(new Event("app:offline"));
    }
    throw err;
  }
}

export function sessionId() {
  if (typeof window === "undefined") return "";
  const key = "sf_session";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  sessionStorage.setItem(key, id);
  return id;
}
