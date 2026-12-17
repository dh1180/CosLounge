import test from "node:test";
import assert from "node:assert/strict";
import { emailSignupResult } from "../src/lib/email-signup.ts";

const sent = { confirmation_sent_at: "2026-12-17T18:00:00Z" };
const signup = (user, session = null) =>
  emailSignupResult({ data: { user, session }, error: null });
const rejected = (code, message = "Error") =>
  emailSignupResult({ data: { user: null, session: null }, error: { code, message } });

test("중복 가입 응답은 발송 시각이 있어도 메일 발송으로 표시하지 않는다", () => {
  assert.equal(signup({ ...sent, identities: [] }), "duplicate");
  assert.equal(rejected("user_already_exists"), "duplicate");
  assert.equal(rejected("email_exists"), "duplicate");
  assert.equal(rejected(undefined, "User already registered"), "duplicate");
});

test("신규 가입, 인증 대기, 초대 계정과 즉시 로그인 응답을 구분한다", () => {
  const user = { ...sent, identities: [{ provider: "email" }] };
  assert.equal(signup(user), "confirmation-sent");
  assert.equal(signup({ ...user, identities: [], invited_at: sent.confirmation_sent_at }), "confirmation-sent");
  assert.equal(signup(user, {}), "signed-in");
});

test("발송 정보가 없거나 요청이 실패하면 성공 안내를 띄우지 않는다", () => {
  assert.equal(signup(null), "unconfirmed");
  assert.equal(signup({ identities: [{ provider: "email" }] }), "unconfirmed");
  assert.equal(rejected("over_email_send_rate_limit"), "error");
  assert.equal(rejected("weak_password"), "error");
});
