export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (DEMO_MODE) {
    const { demoFetch } = await import("./demo-api");
    return demoFetch(path, init);
  }
  return fetch(path, init);
}
export function participantPath() { return DEMO_MODE ? "#/" : "/"; }
export function adminPath() { return DEMO_MODE ? "#/admin" : "/admin"; }
export function participantURL() {
  return DEMO_MODE ? `${location.origin}${location.pathname}#/` : `${location.origin}/`;
}
