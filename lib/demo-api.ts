// GitHub Pages demo only. All data stays in this browser; no backend is called.
import { nameKey, normalizeName, score, shuffledCard, validateAnswers, TARGET_LINES, type Guest } from "./game.ts";
import { PRESENCE_TTL_MS } from "./presence.ts";

type DemoGuest = Guest & { place: number | null };
type Lease = { participantId: string; clientId: string; sequence: number; connected: boolean; lastSeen: number };
type DemoState = { generation: number; startedAt: number | null; meId: string | null; players: DemoGuest[]; leases: Lease[] };
const storageKey = () => `networking-bingo-demo-v1:${location.pathname}`;
function load(): DemoState {
  const saved = localStorage.getItem(storageKey());
  return saved ? JSON.parse(saved) : { generation: 0, startedAt: null, meId: null, players: [], leases: [] };
}
const reply = (value: unknown, status = 200) => Response.json(value, { status });
function execute(path: string, init?: RequestInit): Response {
  const state = load();
  const me = state.players.find(p => p.id === state.meId);
  const method = init?.method || "GET";
  const body = typeof init?.body === "string" && init.body ? JSON.parse(init.body) : {};
  const persist = () => localStorage.setItem(storageKey(), JSON.stringify(state));
  const online = (p: DemoGuest) => state.leases.some(s => s.participantId === p.id && s.connected && s.lastSeen > Date.now() - PRESENCE_TTL_MS);
  if (path === "/api/state") {
    const rankings = state.players.filter(online).sort((a, b) => {
      if (a.place !== null || b.place !== null) return (a.place ?? Infinity) - (b.place ?? Infinity);
      return b.lines - a.lines || b.filled - a.filled || a.joinedAt - b.joinedAt;
    }).map(({ id, name, filled, lines, finishedAt, place }) => ({ id, name, filled, lines, finishedAt, place }));
    return reply({ generation: state.generation, startedAt: state.startedAt, serverTime: Date.now(), total: rankings.length,
      finished: rankings.filter(p => p.finishedAt !== null).length, rankings, me: me ?? null });
  }
  if (path === "/api/admin" && method === "GET") return reply({ participants: state.players.filter(online) });
  if (path === "/api/admin" && method === "POST") {
    if (body.generation !== undefined && body.generation !== state.generation) return reply({ error: "게임이 이미 변경됐어요. 최신 화면을 확인해 주세요." }, 409);
    if (body.action === "reset") {
      if (body.confirmed !== true || body.generation !== state.generation) return reply({ error: "리셋 내용을 확인해 주세요." }, 400);
      state.players = []; state.leases = []; state.meId = null; state.startedAt = null; state.generation++;
      persist(); return reply({ startedAt: null, generation: state.generation, reset: true });
    }
    if (body.action && body.action !== "start") return reply({ error: "알 수 없는 작업이에요." }, 400);
    state.startedAt ??= Date.now(); persist(); return reply({ startedAt: state.startedAt });
  }
  if (path === "/api/register" && method === "POST") {
    if (me) return reply({ me });
    if (body.generation !== undefined && body.generation !== state.generation) return reply({ error: "게임이 리셋됐어요. 다시 이름을 등록해 주세요." }, 409);
    if (typeof body.name !== "string") return reply({ error: "이름을 적어 주세요." }, 400);
    const name = normalizeName(body.name);
    if (!name || name.length > 30 || /[\p{Cc}\p{Cf}]/u.test(name)) return reply({ error: "이름은 1~30자로 적어 주세요." }, 400);
    if (state.players.some(p => nameKey(p.name) === nameKey(name))) return reply({ error: "같은 이름이 있어요. 성이나 별명을 덧붙여 주세요." }, 409);
    const p: DemoGuest = { id: crypto.randomUUID(), name, card: shuffledCard(), answers: Array(9).fill(""),
      filled: 0, lines: 0, version: 0, joinedAt: Date.now(), finishedAt: null, place: null };
    state.players.push(p); state.meId = p.id; persist(); return reply({ me: p }, 201);
  }
  if (path === "/api/presence" && method === "POST") {
    if (!me) return reply({ error: "먼저 이름을 등록해 주세요." }, 401);
    if (typeof body.clientId !== "string" || !Number.isSafeInteger(body.sequence) || body.sequence < 1 || !["ping", "leave"].includes(body.action)) return reply({ error: "접속 요청을 확인해 주세요." }, 400);
    const previous = state.leases.find(s => s.participantId === me.id && s.clientId === body.clientId);
    if (!previous || body.sequence > previous.sequence) {
      const next = { participantId: me.id, clientId: body.clientId, sequence: body.sequence, connected: body.action === "ping", lastSeen: Date.now() };
      if (previous) Object.assign(previous, next); else state.leases.push(next);
      persist();
    }
    return reply({ ok: true });
  }
  if (path === "/api/card" && method === "PATCH") {
    if (!me) return reply({ error: "먼저 이름을 등록해 주세요." }, 401);
    if (!state.startedAt) return reply({ error: "관리자가 게임을 시작하면 입력할 수 있어요." }, 403);
    if (me.finishedAt) return reply({ me });
    if (body.version !== me.version) return reply({ error: "다른 창에서 변경되었어요. 최신 빙고판을 확인해 주세요.", me }, 409);
    const answers = validateAnswers(body.answers, me.name);
    const { filled, lines } = score(answers);
    Object.assign(me, { answers, filled, lines, version: me.version + 1 });
    if (lines >= TARGET_LINES) {
      me.finishedAt = Date.now();
      me.place = state.players.filter(p => p.finishedAt !== null).length;
    }
    persist(); return reply({ me });
  }
  return reply({ error: "알 수 없는 작업이에요." }, 404);
}
export async function demoFetch(path: string, init?: RequestInit): Promise<Response> {
  const run = () => {
    try { return execute(path, init); }
    catch (error) { return reply({ error: (error as Error).message }, 400); }
  };
  // Serialize writes from participant/admin tabs when Web Locks are available.
  return navigator.locks ? navigator.locks.request(storageKey(), run) : run();
}
