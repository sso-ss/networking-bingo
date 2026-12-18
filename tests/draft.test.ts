import test from "node:test";
import assert from "node:assert/strict";
import { mergeDraft, sameAnswers } from "../lib/draft.ts";
test("a save conflict preserves unsaved local edits and merges untouched remote cells", () => {
  const base = ["A", "", "", "", "", "", "", "", ""];
  const local = ["A", "Local name", "", "", "", "", "", "", "Final name"];
  const remote = ["A", "", "Remote name", "", "", "", "", "", ""];
  assert.deepEqual(mergeDraft(base, local, remote), ["A", "Local name", "Remote name", "", "", "", "", "", "Final name"]);
  assert.equal(sameAnswers(["  Ｊａｎｅ  ", "예시   이름"], ["Jane", "예시 이름"]), true);
});
