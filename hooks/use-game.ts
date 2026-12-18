"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { type Guest, type Snapshot, validateAnswers } from "@/lib/game";
import { apiFetch, DEMO_MODE } from "@/lib/client-api";
import { AUTOSAVE_DELAY_MS, mergeDraft, sameAnswers } from "@/lib/draft";
import { PRESENCE_INTERVAL_MS } from "@/lib/presence";

export function useGame(trackPresence = true) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [draft, setDraft] = useState<string[]>(Array(9).fill(""));
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(true);
  const [status, setStatus] = useState("저장 완료");
  const [now, setNow] = useState(Date.now());
  const guest = useRef<Guest | null>(null);
  const generation = useRef<number | null>(null);
  const draftRef = useRef<string[]>(Array(9).fill(""));
  const dirty = useRef(false);
  const saving = useRef(false);
  const composing = useRef(false);
  const autosave = useRef<ReturnType<typeof setTimeout> | null>(null);
  const offset = useRef(0);
  const alive = useRef(true);
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<() => Promise<void>>(async () => {});

  const scheduleSave = useCallback((delay = AUTOSAVE_DELAY_MS) => {
    if (autosave.current) clearTimeout(autosave.current);
    autosave.current = setTimeout(() => { void saveRef.current(); }, delay);
  }, []);
  const setComposing = useCallback((value: boolean) => {
    composing.current = value;
    if (autosave.current) clearTimeout(autosave.current);
    if (!value && dirty.current) scheduleSave();
  }, [scheduleSave]);

  const cache = useCallback((p: Guest, answers: string[]) => {
    try { localStorage.setItem(`networking-bingo-draft-${p.id}`, JSON.stringify({ answers, version: p.version })); } catch {}
  }, []);
  const accept = useCallback((p: Guest, reset = false) => {
    if (guest.current?.id === p.id && guest.current.version > p.version) return;
    const previous = guest.current;
    const first = previous?.id !== p.id;
    const changed = guest.current?.version !== p.version;
    const reopened = Boolean(previous?.finishedAt) && !p.finishedAt;
    guest.current = p;
    if (!first && previous && changed && dirty.current && !reset && !p.finishedAt) {
      const merged = mergeDraft(previous.answers, draftRef.current, p.answers);
      draftRef.current = merged; setDraft(merged);
      dirty.current = !sameAnswers(merged, p.answers);
      cache(p, merged);
      if (dirty.current) scheduleSave();
      return;
    }
    if (reset || p.finishedAt || first || (changed && !saving.current)) {
      let answers = p.answers;
      if (first && !p.finishedAt && !reset) {
        try {
          const cached = JSON.parse(localStorage.getItem(`networking-bingo-draft-${p.id}`) || "null");
          if (cached?.version === p.version && Array.isArray(cached.answers) && cached.answers.length === 9 && cached.answers.every((a: unknown) => typeof a === "string")) answers = cached.answers;
        } catch {}
      }
      draftRef.current = answers;
      setDraft(answers);
      dirty.current = JSON.stringify(answers) !== JSON.stringify(p.answers);
      if (dirty.current) setTimeout(() => { void saveRef.current(); }, 100);
      if (p.finishedAt) { dirty.current = false; setStatus("완료 기록됨"); }
      else if (reopened) { setStatus("저장 완료"); setError(""); }
      else if (reset) {
        dirty.current = false;
        setError("");
        setStatus("새 게임 준비됨");
        try { localStorage.removeItem(`networking-bingo-draft-${p.id}`); } catch {}
      }
    }
  }, [cache, scheduleSave]);
  const refresh = useCallback(async () => {
    try {
      const requestedGuest = guest.current?.id;
      const response = await apiFetch("/api/state", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const state: Snapshot = await response.json();
      if (!alive.current || requestedGuest !== guest.current?.id) return;
      if (generation.current !== null && state.generation < generation.current) return;
      const reset = generation.current !== null && state.generation > generation.current;
      generation.current = state.generation;
      if (reset && retry.current) clearTimeout(retry.current);
      if (reset && autosave.current) clearTimeout(autosave.current);
      offset.current = state.serverTime - Date.now();
      if (state.me && guest.current?.id === state.me.id && guest.current.version > state.me.version) state.me = guest.current;
      setData(state);
      setConnected(true);
      if (!state.me) {
        guest.current = null;
        dirty.current = false;
        if (retry.current) { clearTimeout(retry.current); retry.current = null; }
        draftRef.current = Array(9).fill("");
        setDraft(draftRef.current);
        setError("");
        setStatus("저장 완료");
        try {
          for (const key of Object.keys(localStorage)) {
            if (key.startsWith("networking-bingo-draft-")) localStorage.removeItem(key);
          }
        } catch {}
      } else if (reset || !saving.current) accept(state.me, reset);
    } catch { if (alive.current) setConnected(false); }
  }, [accept]);

  const save = useCallback(async () => {
    const p = guest.current;
    if (autosave.current) clearTimeout(autosave.current);
    if (!p || p.finishedAt || !dirty.current || saving.current || composing.current) return;
    let answers: string[];
    try { answers = validateAnswers(draftRef.current, p.name); }
    catch (e) { setError((e as Error).message); setStatus("이름을 확인해 주세요"); return; }
    saving.current = true;
    const savedGeneration = generation.current;
    setStatus("저장 중…");
    setError("");
    let succeeded = false;
    try {
      const response = await apiFetch("/api/card", { method: "PATCH", keepalive: true,
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, version: p.version }) });
      const result = await response.json() as { me: Guest; error?: string };
      if (generation.current !== savedGeneration || guest.current?.id !== p.id) return;
      if (!response.ok) {
        if (response.status === 409 && result.me) {
          const latest = result.me;
          const merged = latest.finishedAt ? latest.answers : mergeDraft(p.answers, draftRef.current, latest.answers);
          guest.current = latest;
          draftRef.current = merged; setDraft(merged);
          dirty.current = !latest.finishedAt && !sameAnswers(merged, latest.answers);
          cache(latest, merged);
          setData(old => old ? { ...old, me: latest } : old);
          setStatus(latest.finishedAt ? "완료 기록됨" : dirty.current ? "저장 중…" : "저장 완료");
          succeeded = true;
          return;
        }
        throw new Error(result.error || "저장하지 못했어요.");
      }
      const latest: Guest = result.me;
      guest.current = latest;
      dirty.current = !sameAnswers(draftRef.current, answers);
      if (!dirty.current || latest.finishedAt) {
        draftRef.current = latest.answers;
        setDraft(latest.answers);
        dirty.current = false;
      }
      cache(latest, draftRef.current);
      setData(old => old ? { ...old, me: latest } : old);
      setStatus(latest.finishedAt ? "완료 기록됨" : "저장 완료");
      setConnected(true);
      succeeded = true;
      if (latest.finishedAt) void refresh();
    } catch (e) {
      if (generation.current !== savedGeneration || guest.current?.id !== p.id) return;
      setError((e as Error).message || "연결되면 자동으로 다시 저장합니다.");
      setStatus("다시 연결 중");
      if (retry.current) clearTimeout(retry.current);
      retry.current = setTimeout(() => { void saveRef.current(); }, 3000);
    } finally {
      saving.current = false;
      if (succeeded && dirty.current) scheduleSave(30);
    }
  }, [cache, refresh, scheduleSave]);
  saveRef.current = save;

  useEffect(() => {
    alive.current = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      await refresh();
      if (alive.current) timer = setTimeout(poll, document.hidden ? 8000 : 2000);
    };
    void poll();
    const clock = setInterval(() => setNow(Date.now() + offset.current), 1000);
    const online = () => { void refresh(); void saveRef.current(); };
    const visibility = () => { if (!document.hidden) online(); else void saveRef.current(); };
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", visibility);
    return () => { alive.current = false; clearTimeout(timer); clearInterval(clock); if (retry.current) clearTimeout(retry.current); if (autosave.current) clearTimeout(autosave.current);
      window.removeEventListener("online", online); document.removeEventListener("visibilitychange", visibility); };
  }, [refresh]);

  useEffect(() => {
    if (!trackPresence || !data?.me?.id) return;
    const clientId = crypto.randomUUID();
    let sequence = 0;
    let disposed = false;
    let leaving = false;
    const payload = (action: "ping" | "leave") => JSON.stringify({ clientId, sequence: ++sequence, action });
    const ping = async () => {
      if (disposed || leaving) return;
      try {
        const response = await apiFetch("/api/presence", { method: "POST", keepalive: true,
          headers: { "Content-Type": "application/json" }, body: payload("ping") });
        if (response.ok && !disposed && !leaving) void refresh();
      } catch { /* The lease expires if the connection disappears. */ }
    };
    const leave = () => {
      if (leaving) return;
      leaving = true;
      const body = payload("leave");
      if (!DEMO_MODE && navigator.sendBeacon?.("/api/presence", new Blob([body], { type: "application/json" }))) return;
      void apiFetch("/api/presence", { method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json" }, body }).catch(() => {});
    };
    const resume = () => { leaving = false; void ping(); };
    const visible = () => { if (!document.hidden) resume(); };
    void ping();
    const timer = setInterval(() => { void ping(); }, PRESENCE_INTERVAL_MS);
    window.addEventListener("pagehide", leave);
    window.addEventListener("beforeunload", leave);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", visible);
    return () => {
      disposed = true;
      clearInterval(timer);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", visible);
      leave();
    };
  }, [trackPresence, data?.me?.id, refresh]);

  const updateDraft = useCallback((index: number, name: string) => {
    const next = [...draftRef.current]; next[index] = name;
    draftRef.current = next; setDraft(next); dirty.current = true;
    setStatus("입력 중"); setError("");
    if (guest.current) cache(guest.current, next);
    if (!composing.current) scheduleSave();
  }, [cache, scheduleSave]);

  return { data, draft, error, setError, connected, status, now, refresh, accept, save, updateDraft, setComposing };
}
