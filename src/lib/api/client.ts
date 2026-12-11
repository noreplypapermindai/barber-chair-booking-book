// The single doorway between the screens and the data.
// In demo (mock) mode the data lives in this browser. In http mode it calls the real server instead.

import { apiBaseUrl, dataMode } from "@/config/brand";
import type { Command, State, Filters } from "./contracts";
import { seed } from "@/mocks/seed";
import { execute, listShops, availability, DomainError } from "@/mocks/engine";
// The name under which the demo data is saved in this browser.
const KEY = "barberbooking-demo-v1";
// The data currently in memory. Starts as the fresh demo data.
let state: State = seed();
let hydrated = false;
// Screens that asked to be told when the data changes.
const listeners = new Set<() => void>();
// Loads the saved demo data from this browser (once), and keeps other open tabs in step.
export function hydrateStore() {
  if (hydrated || typeof window === "undefined" || dataMode !== "mock") return;
  hydrated = true;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const value = JSON.parse(saved) as State;
      if (value.version === 1) state = value;
    }
  } catch {
    localStorage.removeItem(KEY);
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) {
      try {
        state = JSON.parse(e.newValue) as State;
        emit();
      } catch {
        /* Ignore malformed local data. */
      }
    }
  });
  emit();
}

// Tells every listening screen that the data changed.
function emit() {
  listeners.forEach((fn) => fn());
}

// Lets a screen start (and later stop) listening for changes.
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
// The current data, for React to read.
export const snapshot = () => state;
export const serverSnapshot = () => null;
// Calls the real server (http mode only) and turns a failed reply into a readable error.
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) {
    const body = (await res
      .json()
      .catch(() => ({ message: "The service could not complete your request." }))) as {
      code?: string;
      message?: string;
    };
    throw new DomainError(body.code ?? String(res.status), body.message ?? "Request failed.");
  }
  return res.json() as Promise<T>;
}

// What the screens actually call: list salons, find free times, or run a command.
export const api = {
  async list(filters: Filters = {}) {
    if (dataMode === "http")
      return request<ReturnType<typeof listShops>>(
        `/shops?${new URLSearchParams(
          Object.entries(filters)
            .filter(([, v]) => v !== undefined && v !== "")
            .map(([k, v]) => [k, String(v)]),
        )}`,
      );
    hydrateStore();
    return listShops(state, filters);
  },
  async slots(shopId: number, serviceIds: number[], date: string, staffId: number | null = null) {
    if (dataMode === "http")
      return request<ReturnType<typeof availability>>(
        `/shops/${shopId}/availability?serviceIds=${serviceIds.join(",")}&date=${date}${staffId ? `&staffId=${staffId}` : ""}`,
      );
    hydrateStore();
    return availability(state, shopId, serviceIds, date, staffId);
  },
  async command(command: Command) {
    if (dataMode === "http")
      throw new DomainError(
        "NOT_SUPPORTED",
        "This workspace operation needs the agreed Spring Boot contract. No mock action was performed.",
      );
    hydrateStore();
    // Apply the change through the rule book, save it in this browser, then tell the screens.
    state = command.kind === "reset" ? seed() : execute(state, command);
    localStorage.setItem(KEY, JSON.stringify(state));
    emit();
    return state;
  },
};
