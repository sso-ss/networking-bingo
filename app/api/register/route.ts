import { database, eventState, participant, publicGuest, hash, json, sameOrigin } from "@/lib/server";
import { EVENT_ID, nameKey, normalizeName, shuffledCard } from "@/lib/game";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "잘못된 요청이에요." }, 403);
  try {
    const current = await participant(request);
    if (current) return json({ me: publicGuest(current) });
    const body = await request.json() as { name?: unknown; generation?: unknown };
    if (typeof body.name !== "string") return json({ error: "이름을 적어 주세요." }, 400);
    const name = normalizeName(body.name);
    if (!name || name.length > 30 || /[\p{Cc}\p{Cf}]/u.test(name)) return json({ error: "이름은 1~30자로 적어 주세요." }, 400);
    const event = await eventState();
    if (body.generation !== undefined && body.generation !== event.generation) {
      return json({ error: "게임이 리셋됐어요. 다시 이름을 등록해 주세요." }, 409);
    }
    const existing = await database().prepare("SELECT id FROM participants WHERE event_id = ? AND name_key = ?")
      .bind(EVENT_ID, nameKey(name)).first();
    if (existing) return json({ error: "같은 이름이 있어요. 성이나 별명을 덧붙여 주세요." }, 409);
    const id = crypto.randomUUID();
    const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
    const inserted = await database().prepare(`INSERT INTO participants
      (id, event_id, name, name_key, token_hash, card, answers, joined_at)
      SELECT ?, ?, ?, ?, ?, ?, ?, ? FROM events WHERE id = ? AND generation = ?`)
      .bind(id, EVENT_ID, name, nameKey(name), await hash(token), JSON.stringify(shuffledCard()),
        JSON.stringify(Array(9).fill("")), Date.now(), EVENT_ID, event.generation).run();
    if (!inserted.meta.changes) return json({ error: "게임이 리셋됐어요. 다시 이름을 등록해 주세요." }, 409);
    const row = await database().prepare("SELECT * FROM participants WHERE id = ?").bind(id).first<Record<string, unknown>>();
    if (!row) return json({ error: "게임이 리셋됐어요. 다시 이름을 등록해 주세요." }, 409);
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    return json({ me: publicGuest(row) }, 201, {
      "Set-Cookie": `bingo_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`,
    });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: "입력을 확인해 주세요." }, 400);
    if (String(error).includes("UNIQUE")) return json({ error: "같은 이름이 있어요. 별명을 덧붙여 주세요." }, 409);
    console.error("register", error);
    return json({ error: "등록하지 못했어요. 잠시 후 다시 시도해 주세요." }, 503);
  }
}
