import { database, participant, json, sameOrigin } from "@/lib/server";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "잘못된 요청이에요." }, 403);
  try {
    const p = await participant(request);
    if (!p) return json({ error: "먼저 이름을 등록해 주세요." }, 401);
    const body = await request.json() as { clientId?: unknown; sequence?: unknown; action?: unknown };
    if (!body || typeof body.clientId !== "string" || !/^[a-f0-9-]{36}$/i.test(body.clientId)
      || !Number.isSafeInteger(body.sequence) || (body.sequence as number) < 1
      || (body.action !== "ping" && body.action !== "leave")) {
      return json({ error: "접속 요청을 확인해 주세요." }, 400);
    }
    await database().prepare(`INSERT INTO presence (participant_id, client_id, last_seen, sequence, connected)
      VALUES (?, ?, CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER), ?, ?)
      ON CONFLICT(participant_id, client_id) DO UPDATE SET
        last_seen = excluded.last_seen, sequence = excluded.sequence, connected = excluded.connected
      WHERE excluded.sequence > presence.sequence`)
      .bind(p.id, body.clientId, body.sequence, body.action === "ping" ? 1 : 0).run();
    return json({ ok: true });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: "접속 요청을 확인해 주세요." }, 400);
    console.error("presence", error);
    return json({ error: "접속 상태를 갱신하지 못했어요." }, 503);
  }
}
