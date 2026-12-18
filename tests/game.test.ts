import test from "node:test";
import assert from "node:assert/strict";
import { score, shuffledCard, validateAnswers, nameKey, WINNING_LINES } from "../lib/game.ts";

test("Fisher-Yates retains each of the nine prompts exactly once", () => {
  assert.deepEqual(shuffledCard(max => max - 1), [0,1,2,3,4,5,6,7,8]);
  assert.deepEqual(shuffledCard(() => 0), [1,2,3,4,5,6,7,8,0]);
});
test("all rows, columns and diagonals count as a line", () => {
  for (const line of WINNING_LINES) {
    const answers = Array(9).fill("");
    line.forEach(i => { answers[i] = `Friend ${i}`; });
    assert.equal(score(answers).lines, 1);
    assert.equal(score(answers).filled, 3);
  }
  assert.equal(score(["A","B","C","D","E","F","","",""]).lines, 2);
  assert.equal(score(["A","","B","","C","","D","","E"]).lines, 2);
  assert.equal(score(Array(9).fill("")).lines, 0);
});
test("duplicate identities, own name, invisible names, and malformed cards are rejected", () => {
  const answers = ["Jane", " jane ", "", "", "", "", "", "", ""];
  assert.throws(() => validateAnswers(answers, "Host"), /한 칸/);
  answers[1] = "ＪＡＮＥ";
  assert.throws(() => validateAnswers(answers, "Host"), /한 칸/);
  assert.throws(() => validateAnswers(["Host", ...Array(8).fill("")], "host"), /본인/);
  assert.throws(() => validateAnswers(["\u200b", ...Array(8).fill("")], "Host"), /문자/);
  assert.throws(() => validateAnswers(Array(8).fill(""), "Host"));
  assert.equal(nameKey(" Kim   Jane "), nameKey("kimjane"));
  assert.equal(validateAnswers(["  예시  이름 ", ...Array(8).fill("")], "Host")[0], "예시 이름");
});
