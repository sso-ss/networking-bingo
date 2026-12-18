import test from "node:test";
import assert from "node:assert/strict";
import { demoFetch } from "../lib/demo-api.ts";

test("static demo supports registration, open admin, start gating, finish, presence, and full reset without network", async () => {
  const originals = new Map(["localStorage", "location", "navigator"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const storage = new Map<string, string>();
  try {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } });
    Object.defineProperty(globalThis, "location", { configurable: true, value: { pathname: "/example-repo/" } });
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
    const request = async (path: string, body?: unknown, method = body === undefined ? "GET" : "POST") => {
      const response = await demoFetch(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, data: await response.json() as any };
    };
    assert.equal((await request("/api/admin")).status, 200);
    const registered = await request("/api/register", { name: "Demo Participant", generation: 0 });
    assert.equal(registered.status, 201);
    const me = registered.data.me;
    assert.equal(new Set(me.card).size, 9);
    const answers = ["A", "B", "C", "D", "E", "F", "", "", ""];
    assert.equal((await request("/api/card", { answers, version: 0 }, "PATCH")).status, 403);
    const clientId = crypto.randomUUID();
    await request("/api/presence", { action: "ping", sequence: 1, clientId });
    assert.equal((await request("/api/state")).data.total, 1);
    await request("/api/admin", { action: "start", generation: 0 });
    assert.equal((await request("/api/card", { answers: ["demo participant", ...Array(8).fill("")], version: 0 }, "PATCH")).status, 400);
    const finished = await request("/api/card", { answers, version: 0 }, "PATCH");
    assert.equal(finished.status, 200); assert.equal(finished.data.me.place, 1); assert.equal(finished.data.me.lines, 2);
    await request("/api/presence", { action: "leave", sequence: 2, clientId });
    assert.equal((await request("/api/state")).data.total, 0);
    assert.deepEqual((await request("/api/state")).data.me, finished.data.me);
    await request("/api/presence", { action: "ping", sequence: 3, clientId });
    assert.equal((await request("/api/state")).data.rankings[0].place, 1);
    assert.equal((await request("/api/admin", { action: "reset", generation: 0 })).status, 400);
    assert.equal((await request("/api/admin", { action: "reset", generation: 0, confirmed: true })).status, 200);
    const reset = (await request("/api/state")).data;
    assert.equal(reset.me, null); assert.equal(reset.total, 0); assert.equal(reset.startedAt, null); assert.equal(reset.generation, 1);
    assert.deepEqual(reset.rankings, []);
    assert.equal((await request("/api/register", { name: "Late", generation: 0 })).status, 409);
    const newGuest = await request("/api/register", { name: "Demo Participant", generation: 1 });
    assert.equal(newGuest.status, 201); assert.notEqual(newGuest.data.me.id, me.id); assert.deepEqual(newGuest.data.me.answers, Array(9).fill(""));
  } finally {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key);
    }
  }
});
