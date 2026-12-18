import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { t, en, setLanguage, preferredLanguage } from "../lib/i18n.ts";
import { PROMPTS } from "../lib/config.ts";

test("the default language follows the primary browser locale, with a saved override", () => {
  const savedNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const savedStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let choice: string | null = null;
  try {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => choice } });
    for (const [language, expected] of [["ko-KR", "ko"], ["en-CA", "en"], ["fr-CA", "en"]]) {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: { languages: [language], language } });
      assert.equal(preferredLanguage(), expected);
    }
    choice = "ko"; assert.equal(preferredLanguage(), "ko");
    choice = "en"; assert.equal(preferredLanguage(), "en");
  } finally {
    if (savedNavigator) Object.defineProperty(globalThis, "navigator", savedNavigator); else Reflect.deleteProperty(globalThis, "navigator");
    if (savedStorage) Object.defineProperty(globalThis, "localStorage", savedStorage); else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
test("questions and every translated UI key have an English entry", () => {
  const keys = new Set(PROMPTS);
  for (const file of ["components/bingo-app.tsx", "components/brand.tsx", "components/localized-app.tsx", "hooks/use-game.ts", "lib/game.ts", "app/api/admin/route.ts", "app/api/card/route.ts", "app/api/register/route.ts", "app/api/presence/route.ts", "app/api/state/route.ts"]) {
    const ast = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node: ts.Node) => {
      if (ts.isStringLiteral(node) && /[가-힣]/.test(node.text) && node.text !== "확인") keys.add(node.text);
      ts.forEachChild(node, visit);
    };
    visit(ast);
  }
  for (const key of keys) { assert.ok(en[key], `Missing translation: ${key}`); assert.doesNotMatch(en[key], /[가-힣]/); }
  setLanguage("en"); assert.equal(t("{place}위 완료", { place: 2 }), "#2 · Finished");
  setLanguage("ko"); assert.equal(t("게임 시작"), "게임 시작");
});
