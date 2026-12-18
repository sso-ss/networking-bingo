import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const base = process.argv[2] || 'http://127.0.0.1:5173';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Write tests are restricted to the local test database.');
const origin = new URL(base).origin;
async function call(path, { method = 'GET', body, cookie = '', headers = {} } = {}) {
  const start = performance.now();
  const r = await fetch(base + path, { method, headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: cookie, ...headers }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const raw = await r.text();
  let data; try { data = JSON.parse(raw); } catch { data = raw; }
  return { status: r.status, data, cookie: r.headers.get('set-cookie')?.split(';')[0], ms: performance.now() - start };
}
const state = await call('/api/state'); assert.equal(state.data.startedAt, null, 'Use a fresh local round.');
assert.equal((await call('/api/admin')).status, 200, 'Admin is open in this template.');
assert.equal((await call('/api/admin', { method: 'POST', headers: { Origin: 'https://example.org' } })).status, 403);
const stamp = Date.now().toString(36);
const registrations = await Promise.all(Array.from({ length: 35 }, (_, i) => call('/api/register', { method: 'POST', body: { name: `동시테스트-${stamp}-${i + 1}` } })));
for (const r of registrations) assert.equal(r.status, 201, JSON.stringify(r.data));
await Promise.all(registrations.map(r => call("/api/presence", { method: "POST", cookie: r.cookie, body: { clientId: crypto.randomUUID(), sequence: 1, action: "ping" } })));
assert.equal(new Set(registrations.map(r => r.data.me.id)).size, 35);
for (const r of registrations) assert.deepEqual([...r.data.me.card].sort(), [0,1,2,3,4,5,6,7,8]);
assert.equal((await call('/api/card', { method: 'PATCH', cookie: registrations[0].cookie, body: { version: 0, answers: ['A', ...Array(8).fill('')] } })).status, 403);
const restored = await call('/api/state', { cookie: registrations[0].cookie });
assert.deepEqual(restored.data.me.card, registrations[0].data.me.card);
const adminCookie = '';
const start = await call('/api/admin', { method: 'POST', cookie: adminCookie });
assert.equal(start.status, 200, JSON.stringify(start.data)); assert.ok(start.data.startedAt);
const repeatStart = await call('/api/admin', { method: 'POST', cookie: adminCookie });
assert.equal(repeatStart.data.startedAt, start.data.startedAt, 'Repeated start must preserve timer.');
assert.equal((await call('/api/card', { method: 'PATCH', cookie: registrations[0].cookie, body: { version: 0, answers: ['A', 'a', ...Array(7).fill('')] } })).status, 400);
const edits = await Promise.all([0,1].map(i => call('/api/card', { method: 'PATCH', cookie: registrations[0].cookie, body: { version: 0, answers: [`동시수정${i}`, ...Array(8).fill('')] } })));
assert.deepEqual(edits.map(r => r.status).sort(), [200,409], 'A stale concurrent write must be rejected.');
registrations[0].data.me = edits.find(r => r.status === 200).data.me;
const completions = await Promise.all(registrations.map(r => call('/api/card', { method: 'PATCH', cookie: r.cookie, body: { version: r.data.me.version, answers: ['친구가','친구나','친구다','친구라','친구마','친구바','','',''] } })));
for (const r of completions) { assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.me.lines, 2); assert.ok(r.data.me.finishedAt); }
const final = (await call('/api/state')).data;
const finished = final.rankings.filter(p => registrations.some(r => r.data.me.id === p.id));
assert.equal(finished.length, 35);
assert.deepEqual(finished.map(p => p.place), Array.from({ length: 35 }, (_, i) => i + 1));
const repeated = await call('/api/card', { method: 'PATCH', cookie: registrations[0].cookie, body: { version: 999, answers: Array(9).fill('') } });
assert.equal(repeated.data.me.finishedAt, completions[0].data.me.finishedAt);
const timings = list => { const t = list.map(x => x.ms).sort((a,b) => a-b); return { medianMs: Math.round(t[Math.floor(t.length / 2)]), maxMs: Math.round(t.at(-1)) }; };
const report = { passed: true, concurrentParticipants: 35, registrations: timings(registrations), completions: timings(completions), distinctRandomLayouts: new Set(registrations.map(r => JSON.stringify(r.data.me.card))).size, checks: ['open admin access and cross-origin write rejection', 'start gate enforced', '35 concurrent registrations', 'random card persists', 'start is idempotent', 'duplicate names denied', 'concurrent edit conflict detected', '35 concurrent finishes', 'unique completion ranks', 'finish timestamp immutable'], note: 'Local Cloudflare Workers + D1 preview; excludes production network latency.' };
await writeFile('outputs/concurrency-report.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
