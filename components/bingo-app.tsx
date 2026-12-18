"use client";
import { t } from "@/lib/i18n";
import { useEffect, useState, type FormEvent } from "react";
import { Check, CheckCheck, CircleHelp, Clock3, Crown, Expand, Link2, Loader2, Play, QrCode, Radio, RotateCcw, Sparkles, Trophy, Users, X } from "lucide-react";
import QRCode from "qrcode";
import { BRAND } from "@/lib/config";
import { apiFetch, adminPath, participantURL, DEMO_MODE } from "@/lib/client-api";
import { elapsed, PROMPTS, score, type Ranking, type Guest } from "@/lib/game";
import { Brand } from "@/components/brand";
import { useGame } from "@/hooks/use-game";

const symbols = ["✳", "◒", "⌘", "♡", "✦", "↟", "+", "◎", "↗"];
type Detail = { id: string; card: number[]; answers: string[]; joinedAt: number };

function RankList({ rankings, me, startedAt }: { rankings: Ranking[]; me?: string; startedAt: number | null }) {
  if (!rankings.length) return <div className="empty"><Users size={30}/><p>{t("지금 접속 중인 참가자가 없어요.")}</p><span>{t("QR 코드를 스캔하고 함께해 주세요.")}</span></div>;
  return <div className="rank-list">{rankings.map((p, index) => <div className={`rank-row ${p.id === me ? "is-me" : ""}`} key={p.id}>
    <span className={`rank-number ${p.place === 1 ? "first" : ""}`}>{p.place === 1 ? <Crown size={22}/> : p.place || "–"}</span>
    <span className={`avatar avatar-${index % 4}`}>{p.name.slice(0, 1)}</span>
    <div className="rank-person"><strong>{p.name}{p.id === me && <small>{t("나")}</small>}</strong><span>{p.finishedAt && startedAt ? t("{time}에 완료", { time: elapsed(p.finishedAt - startedAt) }) : t("{filled}/9칸 · {lines}줄", { filled: p.filled, lines: p.lines })}</span></div>
    <div className="rank-result">{p.place ? <span className="finish-pill">{t("{place}위 완료", { place: p.place })}<Check size={12}/></span> : <><div className="mini-progress"><span style={{ width: `${p.filled / 9 * 100}%` }}/></div><span className="muted">{t("진행 중")}</span></>}</div>
  </div>)}</div>;
}

export default function BingoApp({ admin = false }: { admin?: boolean }) {
  const game = useGame(!admin);
  const { data, draft, connected, status, now } = game;
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const [tab, setTab] = useState("card");
  const [help, setHelp] = useState(false);
  const [qr, setQr] = useState("");
  const [shareURL, setShareURL] = useState("");
  const [qrBig, setQrBig] = useState(false);
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetGeneration, setResetGeneration] = useState(0);
  const [adminError, setAdminError] = useState("");
  const [details, setDetails] = useState<Detail[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    const url = participantURL();
    setShareURL(url);
    void QRCode.toDataURL(url, { width: 640, margin: 3, color: { dark: "#151515", light: "#ffffff" }, errorCorrectionLevel: "M" }).then(setQr);
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const r = await apiFetch("/api/admin", { cache: "no-store" });
        if (!r.ok) throw new Error(t("관리자 화면을 불러오지 못했어요. 연결을 확인해 주세요."));
        const result = await r.json() as { participants: Detail[] };
        if (active) { setDetails(result.participants); setAdminError(""); }
      } catch (e) { if (active) setAdminError((e as Error).message); }
      if (active) timer = setTimeout(poll, 2000);
    };
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [admin]);

  useEffect(() => { setTab("card"); setSelected(null); setName(""); }, [data?.generation]);

  async function reset() {
    setResetting(true); setAdminError("");
    try {
      const r = await apiFetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset", generation: resetGeneration, confirmed: true }) });
      const result = await r.json() as { error?: string };
      if (!r.ok) throw new Error(result.error);
      setDetails([]); setSelected(null); setResetOpen(false);
      await game.refresh();
    } catch (e) { setAdminError((e as Error).message); }
    finally { setResetting(false); }
  }

  async function join(e: FormEvent) {
    e.preventDefault(); setJoining(true); game.setError("");
    try {
      const r = await apiFetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, generation: data?.generation }) });
      const result = await r.json() as { me: Guest; error?: string };
      if (!r.ok) throw new Error(result.error);
      await game.refresh();
    } catch (e) { game.setError((e as Error).message || t("연결을 확인해 주세요.")); }
    finally { setJoining(false); }
  }
  async function start() {
    setStarting(true); setAdminError("");
    try {
      const r = await apiFetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", generation: data?.generation }) });
      const result = await r.json() as { error?: string }; if (!r.ok) throw new Error(result.error);
      await game.refresh();
    } catch (e) { setAdminError((e as Error).message); }
    finally { setStarting(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(shareURL); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setAdminError(t("아래 주소를 길게 눌러 복사해 주세요.")); }
  }
  const me = data?.me;
  const started = Boolean(data?.startedAt);
  const myRank = data?.rankings.find(p => p.id === me?.id);
  const savedScore = me ? score(me.answers) : null;
  const completedCells = new Set(savedScore?.completedLines.flat() || []);
  const winner = data?.rankings.find(p => p.place === 1);
  const detail = details.find(p => p.id === selected);
  const detailName = data?.rankings.find(p => p.id === selected)?.name;
  const connectivity = <span className={`connection ${connected ? "" : "offline"}`}><Radio size={14}/>{connected ? t("실시간 연결") : t("재연결 중")}</span>;

  if (!data) return <div className="app-shell"><Brand admin={admin}/><main className="loading-screen"><span className="loading-flower">✳</span><p>{connected ? t("새로운 연결을 준비하고 있어요") : t("연결을 다시 확인하고 있어요")}</p>{!connected && <button className="button secondary" onClick={() => void game.refresh()}>{t("다시 연결")}</button>}</main></div>;

  return <div className={`app-shell ${admin ? "admin-shell" : ""}`}><Brand admin={admin}/>
    {!connected && <div className="offline-banner" role="status">{t("연결을 다시 시도하고 있어요. 입력한 이름은 이 기기에 보관됩니다.")}</div>}
    {admin ? <main className="dashboard">
      <div className="page-heading"><div><span className="eyebrow">LET THE CONNECTIONS BEGIN</span><h1>{t("오늘의 연결, 한눈에.")}</h1><p>{t("참가자를 초대하고, 가장 먼저 완성한 순간을 확인하세요.")}</p></div>{connectivity}</div>
      <div className="stats-grid"><div className="stat"><Users size={20}/><span>{t("현재 접속자")}</span><strong>{data.total}<small>{t("명")}</small></strong></div><div className="stat"><Trophy size={20}/><span>{t("2줄 빙고 완료")}</span><strong>{data.finished}<small>{t("명")}</small></strong></div><div className="stat"><Clock3 size={20}/><span>{started ? t("게임 진행 시간") : t("게임 상태")}</span><strong className={!started ? "waiting-label" : ""}>{data.startedAt ? elapsed(now - data.startedAt) : t("시작 대기")}</strong></div></div>
      <div className="dashboard-grid"><section className="panel leaderboard"><div className="panel-heading"><div><span className="eyebrow">LIVE LEADERBOARD</span><h2>{t("실시간 순위")}</h2></div><span className="count-badge">{data.total}{t("명 접속 중")}</span></div>
        {winner && <div className="winner-strip"><Crown size={28}/><div><span>FIRST BINGO</span><strong>{t("{name}님이 가장 먼저 완성했어요!", { name: winner.name })}</strong></div><span className="winner-time">{data.startedAt && elapsed(winner.finishedAt! - data.startedAt)}</span></div>}
        <div className="rank-labels"><span>{t("순위 / 참가자")}</span><span>{t("진행 상황")}</span></div><RankList rankings={data.rankings} startedAt={data.startedAt}/>
        <p className="table-note">{t("접속 중인 참가자만 표시합니다. 완료 순서는 재접속해도 유지됩니다.")}</p>
        {!!details.length && <div className="inspect-row"><label htmlFor="inspect">{t("참가자 빙고판 확인")}</label><select id="inspect" value={selected || ""} onChange={e => setSelected(e.target.value || null)}><option value="">{t("참가자 선택")}</option>{data.rankings.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
      </section><aside className="host-sidebar"><section className="invite-card"><div className="panel-heading"><h2><QrCode size={20}/>{t("함께 시작해요")}</h2><button className="icon-button" aria-label={t("QR 코드 크게 보기")} onClick={() => setQrBig(true)}><Expand size={18}/></button></div><p>{t("카메라로 스캔하고 이름을 등록하세요.")}</p><button className="qr-frame" onClick={() => setQrBig(true)} aria-label={t("참가 QR 코드 확대")}>{qr && <img src={qr} alt={t("빙고 참가 QR 코드")} width="240" height="240"/>}</button><div className="share-url">{shareURL.replace("https://", "")}</div><button className="button secondary full" onClick={copy}>{copied ? <Check size={16}/> : <Link2 size={16}/>}{copied ? t("복사했어요") : t("참가 링크 복사")}</button></section>
        <section className={`launch-card ${started ? "launched" : ""}`}><span className="eyebrow">HOST CONTROL</span><h2>{started ? t("연결이 시작됐어요") : t("모두 모였나요?")}</h2><p>{started ? t("참가자 화면이 열렸습니다. 2줄을 먼저 완성하는 순간 자동으로 기록돼요.") : t("참가자가 이름을 등록한 뒤 시작을 눌러 주세요. 모든 빙고판이 함께 열립니다.")}</p><button className="button primary full" disabled={started || starting || resetting || !connected} onClick={start}>{started ? <CheckCheck size={18}/> : starting ? <Loader2 className="spin" size={18}/> : <Play size={18}/>} {started ? t("게임 진행 중") : t("게임 시작")}</button><button className="button secondary full reset-trigger" disabled={starting || resetting || !connected} onClick={() => { setAdminError(""); setResetGeneration(data.generation); setResetOpen(true); }}><RotateCcw size={16}/>{t("게임 리셋")}</button>{adminError && <p className="error" role="alert">{t(adminError)}</p>}</section>
        <div className="host-rules"><span>{t("오늘의 룰")}</span><p>{t("3×3 랜덤 빙고 · 먼저 2줄")}<br/>{t("가로·세로·대각선 모두 인정")}<br/>{t("한 사람은 한 칸에만")}</p></div>
      </aside></div>
    </main> : !me ? <main className="welcome"><section className="welcome-copy"><h1>{t("반가운 이름,")}<br/>{t("새로운")}{" "}<span>{t("연결.")}</span></h1><p className="welcome-description">{t("오늘의 대화가 빙고가 되는 순간.")}<br/>{t("사람을 만나고, 이름을 채우고, 2줄을 완성하세요.")}</p><form className="join-form" onSubmit={join}><label htmlFor="guest-name">{t("어떤 이름으로 함께할까요?")}</label><div className="join-input"><input id="guest-name" autoComplete="name" maxLength={30} placeholder={t("이름 또는 별명")} value={name} onChange={e => setName(e.target.value)} required/><button className="button primary" disabled={joining || !connected || !name.trim()}>{joining ? <Loader2 size={18} className="spin"/> : t("참가하기")}</button></div>{game.error && <p className="error" role="alert">{t(game.error)}</p>}<p className="form-hint">{t("이 이름으로 순위에 표시돼요. 중복되면 별명을 더해 주세요.")}</p></form><div className="welcome-bottom"><span><Users size={16}/>{data.total}{t("명 접속 중")}</span><span>{started ? t("게임 진행 중 · 지금도 참가 가능") : t("관리자 시작 후 빙고판이 열려요")}</span></div></section><section className="welcome-art" aria-label={t("네트워킹 빙고 미리보기")}><div className="art-sticker">NICE TO<br/>MEET YOU!<span>✦</span></div><div className="art-board"><div className="art-board-title">NETWORKING<br/><strong>BINGO</strong><span>MAKE YOUR NEXT CONNECTION</span></div><div className="art-grid">{[t("같은 취미"), t("새로운 도전"), t("AI 메이커"), t("사이드 프로젝트"), "HELLO!", t("같은 MBTI"), t("좋아하는 브랜드"), t("새로운 배움"), t("다른 직종")].map((p, i) => <div key={p} className={i === 4 || i === 0 || i === 8 ? "art-marked" : ""}><span>{symbols[i]}</span>{p}{i === 4 && <small>{t("새로운 연결의 시작")}</small>}</div>)}</div><div className="art-caption">{t("9개의 질문. 수많은 이야기.")}</div></div><span className="art-footnote">{BRAND.name} · {BRAND.eventLabel}</span></section></main> : <main className="player">
      <div className="player-heading"><div><h1>{t("{name}님, 반가워요", { name: me.name })}</h1></div><button className="icon-button help-button" aria-label={t("게임 방법")} onClick={() => setHelp(true)}><CircleHelp size={22}/></button></div>
      {!started ? <section className="lobby"><span className="lobby-flower">✳</span><span className="eyebrow">YOU'RE ON THE LIST</span><h2>{t("곧, 연결이 시작됩니다.")}</h2><p>{t("나만의 랜덤 빙고판이 준비됐어요.")}<br/>{t("관리자가 시작하면 자동으로 열립니다.")}</p><div className="lobby-count"><Users size={18}/><strong>{data.total}{t("명")}</strong> {t("함께 기다리는 중")}</div><div className="lobby-status">{connectivity}<span>{t("이 화면을 열어 두세요")}</span></div></section> : <>
        <div className="player-tabs" role="tablist" aria-label={t("빙고 및 순위")}><button role="tab" aria-selected={tab === "card"} className={tab === "card" ? "active" : ""} onClick={() => setTab("card")}>{t("내 빙고판")}</button><button role="tab" aria-selected={tab === "ranks"} className={tab === "ranks" ? "active" : ""} onClick={() => setTab("ranks")}>{t("실시간 순위")}<span>{data.total}</span></button></div>
        {tab === "card" ? <section className="game-card">{me.finishedAt ? <div className="bingo-success" role="status"><Trophy size={26}/><div><strong>{t("빙고!")}{" "}{myRank?.place ? t("{place}위로 ", { place: myRank.place }) : ""}{t("완료했어요.")}</strong><p>{data.startedAt && elapsed(me.finishedAt - data.startedAt)} {t("· 관리자에게 자동으로 기록됐어요.")}</p></div><Sparkles size={24}/></div> : <div className="game-instruction"><span>{t("대화한 분의 이름을 적어 주세요.")}<small>{t("입력하면 자동 저장 · 한 사람당 한 칸")}</small></span><span className="timer"><Clock3 size={15}/>{elapsed(now - data.startedAt!)}</span></div>}
          {game.error && <div className="error card-error" role="alert">{t(game.error)}</div>}
          <div className="board-topline"><strong>NETWORKING BINGO</strong><span>{me.lines}<small> {t("/ 2줄")}</small></span></div><div className="bingo-grid">{me.card.map((prompt, index) => <label key={index} className={`bingo-cell ${me.answers[index] ? "filled" : ""} ${completedCells.has(index) ? "line-complete" : ""}`}><span className="cell-symbol">{me.answers[index] ? <Check size={18}/> : symbols[prompt]}</span><span className="cell-prompt">{t(PROMPTS[prompt])}</span><input aria-label={t("{prompt} 이름", { prompt: t(PROMPTS[prompt]) })} placeholder={t("이름 적기")} maxLength={30} autoComplete="off" enterKeyHint="done" value={draft[index]} disabled={Boolean(me.finishedAt)} onCompositionStart={() => game.setComposing(true)} onCompositionEnd={() => game.setComposing(false)} onChange={e => game.updateDraft(index, e.target.value)} onBlur={() => void game.save()} onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur(); }}/></label>)}</div>
          <div className="board-footer"><span className={`save-status ${status.includes("확인") ? "invalid" : ""}`} aria-live="polite">{status === "저장 중…" ? <Loader2 size={14} className="spin"/> : <CheckCheck size={14}/>} {t(status)}</span><span>{me.filled} {t("/ 9칸")}<i>·</i> {connectivity}</span></div>
          <div className="line-progress"><span>{t("먼저 2줄을 완성하면 성공!")}</span><div>{[0, 1].map(i => <span className={me.lines > i ? "line-dot complete" : "line-dot"} key={i}>{me.lines > i ? <Check size={16}/> : t("{number}줄", { number: i + 1 })}</span>)}</div></div>
        </section> : <section className="panel player-rankings"><div className="panel-heading"><h2>{t("오늘의 연결 순위")}</h2><span className="count-badge">{data.finished}{t("명 완료")}</span></div><RankList rankings={data.rankings} me={me.id} startedAt={data.startedAt}/><p className="table-note">{t("접속 중인 참가자만 표시 · 2줄 완성 시 자동 기록")}</p></section>}
      </>}

    </main>}
    <footer className="footer"><span>{BRAND.name}</span>{!admin && <a href={adminPath()} target={DEMO_MODE ? "_blank" : undefined} rel="noopener">{t("관리자")}</a>}</footer>
    {resetOpen && admin && <div className="modal-backdrop" onClick={() => { if (!resetting) setResetOpen(false); }}><section className="modal reset-modal" role="alertdialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-description" onClick={e => e.stopPropagation()}><h2 id="reset-title">{t("게임을 리셋할까요?")}</h2><p id="reset-description">{t("모든 참가자 등록, 빙고판, 입력한 이름과 완료 순위가 삭제됩니다. 접속 중인 참가자도 이름 등록 화면으로 돌아갑니다.")}<br/><br/>{t("삭제한 기록은 복구할 수 없습니다. 모두 이름을 다시 등록하고 새 빙고판을 받은 뒤, 관리자가 시작해야 게임이 열립니다.")}</p>{adminError && <p className="error" role="alert">{t(adminError)}</p>}<div className="reset-actions"><button autoFocus className="button secondary" disabled={resetting} onClick={() => setResetOpen(false)}>{t("취소")}</button><button className="button primary" disabled={resetting || !connected} onClick={() => void reset()}>{resetting ? <Loader2 className="spin" size={17}/> : <RotateCcw size={17}/>}{t("모두 초기화하기")}</button></div></section></div>}
    {help && <div className="modal-backdrop" onClick={() => setHelp(false)}><section role="dialog" aria-modal="true" aria-label={t("게임 방법")} className="modal help-modal" onClick={e => e.stopPropagation()}><button autoFocus className="icon-button modal-close" aria-label={t("닫기")} onClick={() => setHelp(false)}><X/></button><span className="eyebrow">HOW TO PLAY</span><h2>{t("인사부터, 빙고까지.")}</h2><ol><li>{t("질문에 해당하는 분과 대화해요.")}</li><li>{t("빙고 칸에 그분의 이름을 적어요.")}<br/><small>{t("입력 후 잠시 기다리면 자동 저장! 칸 밖을 누르거나 Enter를 눌러도 저장돼요.")}</small></li><li>{t("가로·세로·대각선 중 2줄을 완성해요.")}</li></ol><p>{t("한 사람은 한 칸에만 적을 수 있어요.")}<br/>{t("본인 이름은 사용할 수 없어요.")}<br/>{t("2줄 완성 시 순위가 자동 기록되고 빙고판이 잠깁니다.")}</p><button className="button primary full" onClick={() => setHelp(false)}>{t("좋아요, 대화하러 갈게요")}</button></section></div>}
    {qrBig && <div className="modal-backdrop" onClick={() => setQrBig(false)}><section className="modal qr-modal" role="dialog" aria-modal="true" aria-label={t("빙고 참가 QR 코드")} onClick={e => e.stopPropagation()}><button autoFocus className="icon-button modal-close" aria-label={t("닫기")} onClick={() => setQrBig(false)}><X/></button><span className="eyebrow">SCAN TO CONNECT</span><h2>{t("오늘의 빙고에 초대합니다.")}</h2>{qr && <img src={qr} alt={t("이 QR 코드를 스캔하여 참가하세요")} width="440" height="440"/>}<p>{t("스캔하고, 이름을 등록하고, 함께해요.")}</p><span className="qr-modal-url">{shareURL}</span></section></div>}
    {detail && <div className="modal-backdrop" onClick={() => setSelected(null)}><section className="modal detail-modal" role="dialog" aria-modal="true" aria-label={t("{name} 빙고판", { name: detailName ?? "" })} onClick={e => e.stopPropagation()}><button autoFocus className="icon-button modal-close" aria-label={t("닫기")} onClick={() => setSelected(null)}><X/></button><span className="eyebrow">PLAYER CARD</span><h2>{t("{name}님의 빙고판", { name: detailName ?? "" })}</h2><div className="bingo-grid">{detail.card.map((p, i) => <div className={`bingo-cell ${detail.answers[i] ? "filled" : ""}`} key={i}><span className="cell-prompt">{t(PROMPTS[p])}</span><strong>{detail.answers[i] || "—"}</strong></div>)}</div></section></div>}
  </div>;
}
