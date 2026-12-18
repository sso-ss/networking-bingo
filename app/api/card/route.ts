import { database, eventState, participant, publicGuest, json, sameOrigin } from "@/lib/server";
import { score, validateAnswers, EVENT_ID, TARGET_LINES } from "@/lib/game";
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return json({ error: "잘못된 요청이에요." }, 403);
  try {
    const p = await participant(request);
    if (!p) return json({ error: "먼저 이름을 등록해 주세요." }, 401);
    const event = await eventState();
    if (!event.started_at) return json({ error: "관리자가 게임을 시작하면 입력할 수 있어요." }, 403);
    if (p.finished_at) return json({ me: publicGuest(p) });
    const body = await request.json() as { answers?: unknown; version?: unknown };
    if (!Number.isInteger(body.version) || body.version !== p.version) {
      return json({ error: "다른 창에서 변경되었어요. 최신 빙고판을 확인해 주세요.", me: publicGuest(p) }, 409);
    }
    let answers: string[];
    try { answers = validateAnswers(body.answers, p.name as string); }
    catch (error) { return json({ error: (error as Error).message }, 400); }
    const { filled, lines } = score(answers);
    const results = await database().batch([
      database().prepare(`UPDATE participants SET answers = ?, filled = ?, lines = ?, version = version + 1,
        finished_at = CASE WHEN ? >= ? THEN CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER) ELSE NULL END
        WHERE id = ? AND version = ? AND finished_at IS NULL
        AND EXISTS (SELECT 1 FROM events WHERE id = ? AND started_at IS NOT NULL)`)
        .bind(JSON.stringify(answers), filled, lines, lines, TARGET_LINES, p.id, body.version, EVENT_ID),
      database().prepare(`INSERT OR IGNORE INTO finishes (participant_id)
        SELECT id FROM participants WHERE id = ? AND version = ? AND finished_at IS NOT NULL`)
        .bind(p.id, (body.version as number) + 1),
    ]);
    const latest = await database().prepare("SELECT * FROM participants WHERE id = ?").bind(p.id).first<Record<string, unknown>>();
    if (!latest) return json({ error: "먼저 이름을 다시 등록해 주세요." }, 401);
    if (!results[0].meta.changes) return json({ error: "다른 창에서 변경되었어요.", me: publicGuest(latest!) }, 409);
    return json({ me: publicGuest(latest!) });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: "입력을 확인해 주세요." }, 400);
    console.error("card", error);
    return json({ error: "저장하지 못했어요. 연결되면 자동으로 다시 시도합니다." }, 503);
  }
}
