import { database, eventState, json, sameOrigin } from "@/lib/server";
import { EVENT_ID } from "@/lib/game";
import { ACTIVE_PARTICIPANT_SQL } from "@/lib/presence";
export const dynamic = "force-dynamic";
export async function GET() {
  const rows = await database().prepare(`SELECT p.id, p.card, p.answers, p.joined_at FROM participants p
    WHERE p.event_id = ? AND ${ACTIVE_PARTICIPANT_SQL}`)
    .bind(EVENT_ID).all();
  return json({ participants: rows.results.map(row => ({ id: row.id, card: JSON.parse(row.card as string),
    answers: JSON.parse(row.answers as string), joinedAt: row.joined_at })) });
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "잘못된 요청이에요." }, 403);
  let body: { action?: string; generation?: number; confirmed?: boolean } = {};
  try { const raw = await request.text(); if (raw) body = JSON.parse(raw); }
  catch { return json({ error: "요청을 확인해 주세요." }, 400); }
  if (!body || typeof body !== "object") return json({ error: "요청을 확인해 주세요." }, 400);
  const event = await eventState();
  if (body.generation !== undefined && body.generation !== event.generation) {
    return json({ error: "게임이 이미 변경됐어요. 최신 화면을 확인해 주세요." }, 409);
  }
  const db = database();
  if (body.action === "reset") {
    if (body.confirmed !== true || body.generation !== event.generation) {
      return json({ error: "리셋 내용을 확인해 주세요." }, 400);
    }
    const guard = "EXISTS (SELECT 1 FROM events WHERE id = ? AND generation = ?)";
    const results = await db.batch([
      db.prepare(`DELETE FROM presence WHERE participant_id IN (SELECT id FROM participants WHERE event_id = ?) AND ${guard}`)
        .bind(EVENT_ID, EVENT_ID, event.generation),
      db.prepare(`DELETE FROM finishes WHERE participant_id IN (SELECT id FROM participants WHERE event_id = ?) AND ${guard}`)
        .bind(EVENT_ID, EVENT_ID, event.generation),
      db.prepare(`DELETE FROM participants WHERE event_id = ? AND ${guard}`)
        .bind(EVENT_ID, EVENT_ID, event.generation),
      db.prepare("UPDATE events SET started_at = NULL, generation = generation + 1 WHERE id = ? AND generation = ?")
        .bind(EVENT_ID, event.generation),
    ]);
    if (!results.at(-1)?.meta.changes) return json({ error: "다른 관리자가 이미 리셋했어요. 화면을 새로 확인해 주세요." }, 409);
    return json({ startedAt: null, generation: event.generation + 1, reset: true });
  }
  if (body.action && body.action !== "start") return json({ error: "알 수 없는 작업이에요." }, 400);
  const result = await db.prepare(`UPDATE events SET started_at = COALESCE(started_at, CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER))
    WHERE id = ? AND generation = ?`).bind(EVENT_ID, event.generation).run();
  if (!result.meta.changes) return json({ error: "게임이 변경됐어요. 다시 확인해 주세요." }, 409);
  return json({ startedAt: (await eventState()).started_at });
}
