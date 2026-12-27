// Run against the CI build with the loopback-only variables in ci.yml.
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { createRequire } from "node:module";
import { site, api, makeFixture, postId } from "./fixture.mjs";

const { chromium } = createRequire(import.meta.url)("playwright-core");
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, api);
assert.equal(process.env.NEXT_PUBLIC_SITE_URL, site);
const { state, server } = makeFixture();
server.listen(4263, "127.0.0.1");
await once(server, "listening");
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "4264", "-H", "127.0.0.1"],
  { stdio: "inherit", windowsHide: true });
let browser;
try {
  for (let i = 0; i < 60; i++) {
    const healthy = await fetch(site + "/api/health").then(r => r.json()).catch(() => null);
    if (healthy?.database === "connected") break;
    if (i === 59 || app.exitCode !== null) throw new Error("Test server unavailable");
    await sleep(250);
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 925 }, locale: "ko-KR", timezoneId: "Asia/Seoul",
  });
  await ctx.route("**/*", route => {
    const url = new URL(route.request().url());
    if (![api, site].includes(url.origin)) return route.abort();
    if (url.pathname === "/api/events") return route.fulfill({ json: { sources: [] } });
    return route.continue();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(10000);
  const go = async path => {
    const response = await page.goto(site + path, { waitUntil: "domcontentloaded", timeout: 30000 });
    assert.ok(response.ok(), path + " failed with " + response.status());
  };
  const main = page.locator("main");
  const search = page.getByLabel("코스친소 검색");
  const count = async n => {
    await search.waitFor();
    await page.waitForFunction(n => document.querySelectorAll("main .promo-board article").length === n, n);
    if (n === 2) assert.doesNotMatch(await main.innerText(), /회원전용테스터|미완료/);
  };
  const login = async () => {
    await go("/login?next=%2Fpromo");
    await page.locator("input[type=email]").fill("qa@example.invalid");
    await page.locator("input[type=password]").fill("local-fixture");
    await page.locator("button[type=submit]").click();
    await page.waitForURL("**/promo");
    await count(3);
    assert.match(await main.innerText(), /회원전용테스터/);
    assert.doesNotMatch(await main.innerText(), /미완료/);
  };

  await go("/promo");
  await count(2);
  await page.waitForFunction(() => !document.querySelector('.promo-board img[src*="/missing"]'));
  for (const value of [" @ALPHA ", "https://coslounge.com/@alpha", "@test_x", "＠ａｌｐｈａ", " 라운지 "]) {
    await search.fill(value);
    await count(1);
    assert.match(await main.innerText(), /라운지/);
  }
  await search.fill("@member");
  await count(0);
  await page.getByText("조건 초기화").click();
  await count(2);
  await page.getByLabel("역할", { exact: true }).selectOption("spectator");
  await count(1);
  await page.getByLabel("역할", { exact: true }).selectOption("all");
  await count(2);
  await page.locator('article a[href="/@alpha"]').first().click();
  await page.waitForURL("**/@alpha");
  await main.getByText("@alpha", { exact: true }).first().waitFor();
  await go("/@member");
  await main.getByText(/회원 전용 프로필은 로그인/).first().waitFor();
  assert.doesNotMatch(await main.innerText(), /회원전용테스터/);
  console.log("Public cards, avatar fallback, search, filters and member-only link passed");

  state.mode = "partial";
  await go("/promo");
  await count(2);
  assert.match(await main.innerText(), /활동 성향·사진/);
  state.mode = "failure";
  await go("/promo");
  await count(0);
  assert.match(await main.innerText(), /정보를 불러오지/);
  assert.doesNotMatch(await main.innerText(), /프로필이 없어요/);
  state.mode = "ok";
  await page.getByText("다시 시도", { exact: true }).first().click();
  await count(2);
  state.mode = "empty";
  await go("/promo");
  await count(0);
  assert.match(await main.innerText(), /아직 볼 수 있는/);
  state.mode = "ok";
  console.log("Partial data, retry and empty list passed");

  await login();
  await page.locator('article a[href="/@member"]').first().click();
  await page.waitForURL("**/@member");
  await main.getByText("회원전용테스터", { exact: true }).first().waitFor();
  const edit = main.getByRole("button", { name: "프로필 수정", exact: true });
  const dialog = page.getByRole("dialog", { name: "프로필 수정" });
  const save = dialog.getByRole("button", { name: "변경 사항 저장" });
  await edit.click();
  await dialog.getByLabel("자기소개", { exact: true }).fill("수정한 소개");
  state.mode = "write-failure";
  await save.click();
  await dialog.getByText(/프로필을 저장하지 못했습니다/).waitFor();
  assert.equal(state.saved, null);
  state.mode = "ok";
  await save.click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(Object.hasOwn(state.saved.p_profile, "visibility"), false);
  await go("/promo");
  await count(3);
  await main.getByText("수정한 소개", { exact: true }).waitFor();
  await go("/@member");
  await edit.click();
  await dialog.getByLabel("코스친소 한 줄 소개").fill("별도 한 줄 소개");
  await save.click();
  await dialog.waitFor({ state: "hidden" });
  await go("/promo");
  await count(3);
  await main.getByText("별도 한 줄 소개", { exact: true }).waitFor();
  console.log("Failed edit, retry, bio fallback and explicit headline after reload passed");

  await go("/settings");
  await main.getByRole("button", { name: /전체 공개/ }).click();
  await page.getByText(/프로필이 전체 공개/).first().waitFor();
  const guest = await browser.newPage();
  await guest.route("**/*", route => [site, api].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  await guest.goto(site + "/promo", { waitUntil: "domcontentloaded" });
  await guest.getByLabel("코스친소 검색").waitFor();
  assert.equal(await guest.locator(".promo-board article").count(), 3);
  await main.getByRole("button", { name: /로그인 회원만 공개/ }).click();
  await page.getByText(/프로필이 로그인 회원 전용/).first().waitFor();
  await guest.reload({ waitUntil: "domcontentloaded" });
  await guest.getByLabel("코스친소 검색").waitFor();
  assert.equal(await guest.locator(".promo-board article").count(), 2);
  await guest.close();
  console.log("Visibility changes checked from a separate signed-out browser context");

  await go("/community");
  // The desktop editor stays open. Only the mobile layout has a compose toggle.
  await page.getByLabel("새 게시글").fill("코스 이야기 #테스트태그 #테스트태그");
  await page.locator("#feed-composer button[type=submit]").click();
  await page.getByText("타임라인에 새 글이 게시되었습니다.").waitFor();
  assert.deepEqual(state.post.tags, ["테스트태그"]);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByLabel("새 게시글").waitFor();
  const post = page.locator("article").filter({ hasText: "코스 이야기" });
  assert.equal((await post.innerText()).split("#테스트태그").length - 1, 1);
  console.log("Community publish, reload and hashtag deduplication passed");

  await go("/promo");
  await count(3);
  const logout = page.locator('header button[aria-label="로그아웃"]');
  state.mode = "logout-failure";
  await logout.click();
  await page.getByText(/로그아웃하지 못했어요/).waitFor();
  await count(3);
  state.mode = "ok";
  await logout.click();
  await count(2);
  await page.reload({ waitUntil: "domcontentloaded" });
  await count(2);
  console.log("Desktop member profile, failed logout, successful logout and reload passed");

  await page.setViewportSize({ width: 375, height: 812 });
  await login();
  await go("/community");
  await page.getByRole("button", { name: "글쓰기", exact: true }).click();
  await page.getByLabel("새 게시글").fill("모바일 임시 작성");
  await page.getByRole("button", { name: "접기", exact: true }).click();
  await page.getByRole("button", { name: "이어쓰기", exact: true }).click();
  assert.equal(await page.getByLabel("새 게시글").inputValue(), "모바일 임시 작성");
  await go("/promo");
  await count(3);
  await page.getByRole("button", { name: "내 메뉴", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "로그아웃", exact: true }).click();
  await count(2);
  await go("/community#" + postId);
  await page.getByText("공유 댓글 확인").first().waitFor();
  console.log("Mobile login, logout and shared comments passed");

  for (const path of ["/", "/events", "/team", "/pro/makeup", "/pro/photo", "/pro/wig",
    "/pro/craft", "/partner", "/saved", "/guidelines", "/privacy", "/terms", "/mascots"]) {
    await go(path);
    await main.waitFor();
    assert.ok((await main.innerText()).trim(), path + " has no main content");
  }
  for (const path of ["/settings", "/chat", "/onboarding"]) {
    await go(path);
    const url = new URL(page.url());
    assert.equal(url.pathname, "/login");
    assert.equal(url.searchParams.get("next"), path);
  }
  assert.deepEqual(errors, []);
  console.log("Navigation and sign-in redirects passed");
} finally {
  await browser?.close();
  app.kill();
  server.close();
}
