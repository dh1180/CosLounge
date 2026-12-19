import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { canApplyToTeam } from "../src/lib/team-eligibility.ts";
import { persistProfile } from "../src/lib/supabase/profile-writes.ts";
import {
  literalHandlePattern, signInDestination, resolveSignInDestination, onboardingDestination,
} from "../src/lib/security.ts";

const resolver = registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/security") {
      return { url: new URL("../src/lib/security.ts", import.meta.url).href, shortCircuit: true };
    }
    return next(name, context);
  },
});
const { syncVerifiedXIdentity } = await import("../src/lib/supabase/x-identity.ts");
resolver.deregister();

test("성인 전용 팀코에는 연령이 확인된 성인만 지원할 수 있다", () => {
  for (const age of ["minor", "adult", undefined]) {
    assert.equal(canApplyToTeam("all", age, true), true);
    assert.equal(canApplyToTeam("adult_only", age, true), age === "adult");
    assert.equal(canApplyToTeam("adult_only", age, false), false);
  }
});

test("아이디 중복 검사에서 밑줄은 글자 한 칸을 뜻하는 와일드카드가 아니다", () => {
  assert.equal(literalHandlePattern("cos_2026_kr"), "cos\\_2026\\_kr");
  assert.equal(literalHandlePattern("cos2026"), "cos2026");
});

const query = ({ data, error = null }) => ({
  from() { return this; },
  select() { return this; },
  eq() { return this; },
  async maybeSingle() { return { data, error }; },
});

test("재로그인 시 미완료 계정은 프로필을 거치고, 원래 쿼리와 경로가 유지된다", async () => {
  const target = "/team/abc?view=all&k=photo";
  const resume = "/onboarding?next=" + encodeURIComponent(target);
  const account = (done) => query({ data: { onboarding_completed: done } });
  assert.equal(await resolveSignInDestination(account(false), "uid", target), resume);
  assert.equal(await resolveSignInDestination(account(true), "uid", target), target);
  assert.equal(await resolveSignInDestination(query({ data: null }), "uid", target), resume);
  assert.equal(await resolveSignInDestination(query({ data: null, error: {} }), "uid", target), resume);
  assert.equal(signInDestination(resume, false), resume);
  assert.equal(signInDestination(resume, true), target);
  assert.equal(onboardingDestination(new URL(resume, "https://example.com").searchParams.get("next"), "user"), target);
  assert.equal(signInDestination(null, false), "/onboarding");
  assert.equal(signInDestination("/login?next=/login", false), "/onboarding");
  assert.equal(signInDestination("//example.com", true), "/");
  assert.equal(signInDestination("/auth/reset-password", false), "/auth/reset-password");
});

const user = {
  id: "self", handle: "photo_test", nickname: "사진사", region: "부산/경남",
  bio: "사진 찍어요", ageGroup: "minor", visibility: "members_only", xVerified: true,
  xHandle: "@my_id", roles: ["photo"], mainGenres: ["자유"],
  tendency: { playStyle: "즐코 위주", headline: "", avoidNotes: "", socialTags: [] },
};

test("코스친소 가져오기는 연령·공개 범위·인증 계정·아이디를 수정하지 않는다", async () => {
  const client = { async rpc(name, { p_profile, p_tendency }) {
    assert.equal(name, "save_profile");
    assert.equal(p_profile.id, user.id);
    assert.equal(p_profile.nickname, "변경");
    assert.equal(p_tendency.play_style, user.tendency.playStyle);
    for (const key of ["age_group", "visibility", "handle", "x_handle", "insta_handle", "open_chat_url"]) {
      assert.ok(!(key in p_profile));
    }
    return { data: user.id };
  }};
  await persistProfile(client, user, {
    ...user, nickname: "변경", ageGroup: "adult", visibility: "public", xHandle: "@test", handle: "test",
  }, "import");
});

test("프로필과 성향 저장이 거부되거나 내 행을 갱신하지 못하면 실패한다", async () => {
  for (const result of [{ data: null }, { data: user.id, error: new Error("failed") }, { data: "another" }]) {
    const client = { rpc: async () => result };
    for (const mode of ["edit", "import"]) {
      await assert.rejects(persistProfile(client, user, user, mode));
    }
  }
});

test("가입 완료는 본인의 미완료 행만 갱신하며 동의와 공개 범위를 함께 반영한다", async () => {
  const actor = {
    ...query({ data: null }),
    filters: {},
    eq(field, value) { this.filters[field] = value; return this; },
    update(patch) { this.patch = patch; return this; },
    async single() { return { data: { id: "self" } }; },
  };
  await persistProfile(actor, user, user, "onboarding");
  assert.deepEqual(actor.filters, { id: user.id, onboarding_completed: false });
  assert.equal(actor.patch.onboarding_completed, true);
  assert.ok(actor.patch.agreed_terms_at);
  assert.equal(actor.patch.visibility, "members_only");
  assert.equal(actor.patch.age_group, "minor");
  assert.ok(!("x_handle" in actor.patch));
  actor.single = async () => ({ data: null });
  await assert.rejects(persistProfile(actor, user, user, "onboarding"));
});

test("X OAuth 신원과 실제 저장 결과가 모두 맞을 때만 인증 성공을 표시한다", async () => {
  const profile = { id: user.id, x_verified: true, x_handle: "@real" };
  const auth = {
    id: user.id, identities: [{ provider: "twitter", identity_data: { user_name: "real" } }],
    user_metadata: { user_name: "edited" },
  };
  const client = {
    ...query({ data: { x_verified: false } }),
    update(patch) { assert.equal(patch.x_handle, "@real"); return this; },
    async single() { return this.result; },
  };
  for (const result of [
    { error: new Error("rejected"), data: profile }, { data: null }, { data: { ...profile, id: "wrong" } },
    { data: { ...profile, x_verified: false } }, { data: { ...profile, x_handle: "@other" } },
  ]) {
    client.result = result;
    assert.equal((await syncVerifiedXIdentity(client, auth)).verified, false);
  }
  client.result = { data: profile };
  assert.deepEqual(await syncVerifiedXIdentity(client, auth), { verified: true, xHandle: "@real" });
  assert.deepEqual(await syncVerifiedXIdentity(query({ data: profile }), auth), { verified: true, xHandle: "@real" });
  auth.identities[0].identity_data = {};
  assert.equal((await syncVerifiedXIdentity(client, auth)).verified, false);
});
