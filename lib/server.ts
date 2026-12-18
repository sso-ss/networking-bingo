import { env } from "cloudflare:workers";
import { EVENT_ID, type Guest } from "./game";

export function database() {
  if (!env.DB) throw new Error("Database binding missing");
  return env.DB;
}
export async function eventState() {
  const db = database();
  let event = await db.prepare("SELECT started_at, generation FROM events WHERE id = ?").bind(EVENT_ID).first<{ started_at: number | null; generation: number }>();
  if (!event) {
    await db.prepare("INSERT OR IGNORE INTO events (id) VALUES (?)").bind(EVENT_ID).run();
    event = (await db.prepare("SELECT started_at, generation FROM events WHERE id = ?").bind(EVENT_ID).first<{ started_at: number | null; generation: number }>())!;
  }
  return event;
}
export async function hash(value: string) {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");
}
export function cookie(request: Request) {
  return request.headers.get("cookie")?.match(/(?:^|;\s*)bingo_session=([a-f0-9]{64})/i)?.[1] ?? null;
}
export async function participant(request: Request) {
  const token = cookie(request);
  if (!token) return null;
  return database().prepare("SELECT * FROM participants WHERE token_hash = ? AND event_id = ?")
    .bind(await hash(token), EVENT_ID).first<Record<string, unknown>>();
}
export function publicGuest(p: Record<string, unknown>): Guest {
  return { id: p.id as string, name: p.name as string, card: JSON.parse(p.card as string),
    answers: JSON.parse(p.answers as string), filled: p.filled as number, lines: p.lines as number,
    version: p.version as number, joinedAt: p.joined_at as number, finishedAt: p.finished_at as number | null };
}
export function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store, private", ...extra } });
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin === new URL(request.url).origin;
}
