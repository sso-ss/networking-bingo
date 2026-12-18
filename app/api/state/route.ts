import { database, eventState, publicGuest, json, cookie, hash } from "@/lib/server";
import { EVENT_ID } from "@/lib/game";
import { ACTIVE_PARTICIPANT_SQL } from "@/lib/presence";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await eventState();
    const token = cookie(request);
    const tokenHash = token ? await hash(token) : "";
    const db = database();
    const [events, players, rows] = await db.batch<Record<string, unknown>>([
      db.prepare("SELECT started_at, generation FROM events WHERE id = ?").bind(EVENT_ID),
      db.prepare("SELECT * FROM participants WHERE token_hash = ? AND event_id = ?").bind(tokenHash, EVENT_ID),
      db.prepare(`WITH ranked AS (
        SELECT p.id, p.name, p.filled, p.lines, p.finished_at, p.joined_at, f.sequence,
        CASE WHEN f.sequence IS NOT NULL THEN ROW_NUMBER() OVER (
          ORDER BY CASE WHEN f.sequence IS NULL THEN 1 ELSE 0 END, f.sequence ASC, p.joined_at ASC, p.id ASC
        ) ELSE NULL END AS place, ${ACTIVE_PARTICIPANT_SQL} AS is_online
        FROM participants p LEFT JOIN finishes f ON f.participant_id = p.id
        WHERE p.event_id = ?)
        SELECT id, name, filled, lines, finished_at, place FROM ranked WHERE is_online = 1
        ORDER BY CASE WHEN sequence IS NULL THEN 1 ELSE 0 END,
        sequence ASC, lines DESC, filled DESC, joined_at ASC, id ASC`).bind(EVENT_ID),
    ]);
    const event = events.results[0];
    const me = players.results[0];
    const rankings = rows.results.map(p => ({ id: p.id, name: p.name, filled: p.filled,
      lines: p.lines, finishedAt: p.finished_at, place: p.place }));
    return json({ generation: event.generation, startedAt: event.started_at, serverTime: Date.now(), total: rankings.length,
      finished: rankings.filter(p => p.finishedAt !== null).length, rankings, me: me ? publicGuest(me) : null });
  } catch (error) {
    console.error("state", error);
    return json({ error: "연결을 확인하고 잠시 후 다시 시도해 주세요." }, 503);
  }
}
