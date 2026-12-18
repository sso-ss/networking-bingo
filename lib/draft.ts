import { normalizeName } from "./game.ts";
export const AUTOSAVE_DELAY_MS = 800;
export function sameAnswers(a: string[], b: string[]) {
  return a.length === b.length && a.every((value, i) => normalizeName(value) === normalizeName(b[i]));
}
// Keep local edits; incorporate remote updates to cells that were untouched here.
export function mergeDraft(base: string[], local: string[], remote: string[]) {
  return local.map((value, i) => normalizeName(value) !== normalizeName(base[i]) ? value : remote[i]);
}
