"use client";
import { useEffect, useState } from "react";
import BingoApp from "./bingo-app";
import { preferredLanguage, setLanguage, t, type Locale } from "@/lib/i18n";
import { adminPath, participantPath, DEMO_MODE } from "@/lib/client-api";
export default function LocalizedApp({ admin = false }: { admin?: boolean }) {
  const [locale, setLocale] = useState<Locale>("ko");
  useEffect(() => {
    const update = () => setLocale(preferredLanguage());
    const stored = (event: StorageEvent) => { if (event.key === "networking-bingo-language") update(); };
    update();
    window.addEventListener("languagechange", update);
    window.addEventListener("storage", stored);
    return () => { window.removeEventListener("languagechange", update); window.removeEventListener("storage", stored); };
  }, []);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  setLanguage(locale);
  function choose(next: Locale) {
    try { localStorage.setItem("networking-bingo-language", next); } catch {}
    setLocale(next);
  }
  return <>
    <div className="language-bar" aria-label={t("언어 선택")}><button aria-pressed={locale === "ko"} onClick={() => choose("ko")}>한국어</button><button aria-pressed={locale === "en"} onClick={() => choose("en")}>English</button></div>
    {DEMO_MODE && <aside className="demo-banner">{t("브라우저 체험용 데모 · 기록은 이 브라우저에만 저장됩니다. 다른 기기와 공유되지 않습니다.")} <a href={participantPath()} target={admin ? "_blank" : undefined} rel="noopener">{t("참가 화면")}</a><a href={adminPath()} target={!admin ? "_blank" : undefined} rel="noopener">{t("관리자")}</a></aside>}
    {admin && <aside className="demo-banner">{t("로그인 없이 사용하는 관리자 화면입니다. 누구나 게임 시작·리셋과 참가 기록 조회를 할 수 있습니다.")}</aside>}
    <BingoApp admin={admin} />
  </>;
}
