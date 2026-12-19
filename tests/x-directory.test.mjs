import test from "node:test";
import assert from "node:assert/strict";
import { homeDirectory, directoryFor, filterListings, publicListings, specialties } from "../src/lib/work-directory.ts";
import { xAccounts, xSearchTerms } from "../src/lib/x-directory.ts";

function findXAccounts(category, query, specialty) {
  return filterListings(directoryFor(category, xAccounts), query, specialty, "X");
}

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
    assert.ok(results.length && results.every((item) => item.category === category && item.source === "X"));
  }
});

test("craft filters combine with search and include mixed workshops", () => {
  assert.equal(findXAccounts("craft", "폼폼샵", "의상").length, 0);
  assert.equal(findXAccounts("craft", "폼폼샵", "소품").length, 1);
  for (const filter of ["의상", "소품"]) {
    assert.equal(findXAccounts("craft", "다락", filter)[0].handle, "Daraklab_shop");
  }
});

test("all links are distinct, HTTPS and routed to their listed platform", () => {
  const domains = {
    "숨고": ["soomgo.com"], "번개장터": ["m.bunjang.co.kr"], "크레페": ["crepe.cm"],
    "크몽": ["kmong.com"], "잡고": ["www.jobgo.ac"], "포스타입": ["www.postype.com"],
    "모카": ["moca.photo"], "Cosly": ["cosly.link"], "Gangnam Finds": ["gangnamfinds.com"],
    "공식 사이트": ["kasha-connection.com", "nnnn.company", "rocloset.com"],
  };
  const urls = new Set();
  for (const item of publicListings) {
    const url = new URL(item.url);
    assert.equal(url.protocol, "https:");
    assert.ok(domains[item.source].includes(url.hostname), item.url);
    assert.ok(!urls.has(url.href));
    urls.add(url.href);
    assert.ok(item.name.trim() && item.service.trim() && Object.hasOwn(xSearchTerms, item.category));
    const filters = specialties[item.category];
    if (filters) assert.ok(filters.some((part) => item.service.includes(part)));
  }
});

test("platform, work type, and query filters intersect without mixing X accounts", () => {
  const photos = directoryFor("photo", xAccounts);
  assert.equal(filterListings(photos, "토라", "보정", "크레페").length, 1);
  assert.equal(filterListings(photos, "토라", "촬영", "크레페").length, 0);
  assert.equal(filterListings(photos, "토라", "", "X").length, 0);
  assert.equal(filterListings(photos, "모글", "촬영", "모카")[0].name, "모글");
  assert.equal(filterListings(directoryFor("craft", xAccounts), "심파티", "의상", "숨고").length, 1);
  assert.equal(filterListings(directoryFor("wig", xAccounts), "먀낭", "", "번개장터").length, 1);
  assert.equal(filterListings(directoryFor("makeup", xAccounts), "특수분장", "", "크몽")[0].name, "BLURSH");
});

test("home search mixes categories, keeps unique links and displays closing notices", () => {
  const labels = { makeup: "메쿠사", photo: "사진사", wig: "가발 세팅", craft: "의상·소품 수주" };
  const search = (q) => homeDirectory(xAccounts, q, labels);
  const all = search("");
  assert.equal(all.length, new Set(all.map(item => item.url)).size);
  assert.equal(new Set(all.slice(0,4).map(item => item.category)).size, 4);
  assert.equal(search("@garubilu")[0].category, "craft");
  assert.ok(search("사진사").some(item => item.handle === "Kacchan23420"));
  assert.match(search("튀김집")[0].notice, /1월까지 주문 마감/);
  assert.deepEqual(search("no-match-9999"), []);
});
