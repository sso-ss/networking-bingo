import { PROMPTS } from "./config.ts";
export { EVENT_ID, PROMPTS } from "./config.ts";
export const TARGET_LINES = 2;
export const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
export function normalizeName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}
export function nameKey(value: string) {
  return normalizeName(value).replace(/\s/gu, "").toLocaleLowerCase("en-US");
}
export function shuffledCard(randomInt: (max: number) => number = (max) => {
  const buffer = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
  return buffer[0] % max;
}) {
  const card = PROMPTS.map((_, i) => i);
  for (let i = card.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [card[i], card[j]] = [card[j], card[i]];
  }
  return card;
}
export function score(answers: string[]) {
  const completedLines = WINNING_LINES.filter(line => line.every(i => Boolean(answers[i]?.trim())));
  return { filled: answers.filter(a => a.trim()).length, lines: completedLines.length, completedLines };
}
export function validateAnswers(input: unknown, ownName: string): string[] {
  if (!Array.isArray(input) || input.length !== 9 || input.some(x => typeof x !== "string")) {
    throw new Error("9칸의 이름을 확인해 주세요.");
  }
  const answers = input.map(normalizeName);
  const seen = new Set<string>();
  for (const answer of answers) {
    if (!answer) continue;
    if (answer.length > 30) throw new Error("이름은 30자까지 입력할 수 있어요.");
    if (/[\p{Cc}\p{Cf}]/u.test(answer)) throw new Error("이름에 사용할 수 없는 문자가 있어요.");
    const key = nameKey(answer);
    if (key === nameKey(ownName)) throw new Error("본인 대신 대화한 분의 이름을 적어 주세요.");
    if (seen.has(key)) throw new Error("한 사람은 한 칸에만 적을 수 있어요.");
    seen.add(key);
  }
  return answers;
}
export type Guest = {
  id: string; name: string; card: number[]; answers: string[];
  filled: number; lines: number; version: number; joinedAt: number;
  finishedAt: number | null;
};
export type Ranking = { id: string; name: string; filled: number; lines: number; finishedAt: number | null; place: number | null; };
export type Snapshot = { generation: number; startedAt: number | null; serverTime: number; total: number; finished: number; rankings: Ranking[]; me: Guest | null; };
export function elapsed(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
