import test from "node:test";
import assert from "node:assert/strict";
import { findXAccounts, xAccounts, xSearchTerms } from "../src/lib/x-directory.ts";

test("public links use unique X handles and supported categories", () => {
  const handles = new Set();
  for (const { handle, name, work } of xAccounts) {
    assert.match(handle, /^[a-zA-Z0-9_]{1,15}$/);
    assert.ok(!handles.has(handle.toLowerCase()), handle);
    handles.add(handle.toLowerCase());
    assert.ok(name.trim() && Object.keys(work).length);
    for (const [category, label] of Object.entries(work)) {
      assert.ok(Object.hasOwn(xSearchTerms, category) && label.trim());
    }
    if (work.craft) assert.match(work.craft, /의상|소품/);
  }
});

test("search matches name, handle and specialty only in the active category", () => {
  assert.equal(findXAccounts("makeup", " @BACKME_C0S ")[0].name, "백미");
  assert.equal(findXAccounts("photo", "고니 포토")[0].handle, "gony_photo");
  assert.equal(findXAccounts("wig", "구매대행")[0].name, "코노리");
  assert.equal(findXAccounts("makeup", "가발").length, 0);
  for (const category of Object.keys(xSearchTerms)) {
    const results = findXAccounts(category);
    assert.ok(results.length && results.every(({ work }) => work[category]));
  }
});

test("craft filters combine with search and include mixed workshops", () => {
  assert.equal(findXAccounts("craft", "폼폼샵", "의상").length, 0);
  assert.equal(findXAccounts("craft", "폼폼샵", "소품").length, 1);
  for (const filter of ["의상", "소품"]) {
    assert.equal(findXAccounts("craft", "다락", filter)[0].handle, "Daraklab_shop");
  }
});
