import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkRateLimit,
  detectImageMime,
  mimeToExtension,
  resolvePublicOrigin,
  sanitizeExternalUrl,
  sanitizeRedirectPath,
  validateHandle,
} from "../src/lib/security.ts";

test("핸들 검증은 형식과 예약어를 차단한다", () => {
  assert.deepEqual(validateHandle("@yuna_cos"), {
    ok: true,
    handle: "yuna_cos",
  });
  assert.equal(validateHandle("ab").ok, false);
  assert.equal(validateHandle("한글아이디").ok, false);
  assert.equal(validateHandle("admin").ok, false);
  assert.equal(validateHandle("@Settings").ok, false);
  assert.equal(validateHandle("cos_2026_kr").ok, true);
});

test("외부 URL 정제는 http/https만 허용하고 XSS 스킴을 차단한다", () => {
  assert.equal(
    sanitizeExternalUrl("https://open.kakao.com/o/test123"),
    "https://open.kakao.com/o/test123"
  );
  assert.equal(sanitizeExternalUrl("javascript:alert(1)"), undefined);
  assert.equal(
    sanitizeExternalUrl("data:text/html,<script>alert(1)</script>"),
    undefined
  );
  assert.equal(sanitizeExternalUrl("   "), undefined);
});

test("리다이렉트 경로 정제는 오픈 리다이렉트를 방지한다", () => {
  assert.equal(sanitizeRedirectPath("/team?q=원신"), "/team?q=원신");
  assert.equal(sanitizeRedirectPath("//evil.example.com"), "/");
  assert.equal(sanitizeRedirectPath("https://evil.example.com"), "/");
  assert.equal(sanitizeRedirectPath("/team\r\nSet-Cookie: a=1"), "/");
  assert.equal(sanitizeRedirectPath(null), "/");
});

test("이미지 매직 바이트 검증은 실제 이미지 헤더만 허용한다", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  const fakeRiff = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
  const svgSpoof = new TextEncoder().encode("<svg onload=alert(1)></svg>");

  assert.equal(detectImageMime(png), "image/png");
  assert.equal(mimeToExtension("image/png"), "png");
  assert.equal(detectImageMime(jpg), "image/jpeg");
  assert.equal(detectImageMime(webp), "image/webp");
  assert.equal(detectImageMime(fakeRiff), null);
  assert.equal(detectImageMime(svgSpoof), null);
});

test("슬라이딩 윈도우 속도 제한이 한도를 초과하면 차단하고 윈도우 경과 후 복구한다", () => {
  const key = `unit-test-${Date.now()}`;
  const t0 = 1_000_000;
  assert.equal(checkRateLimit(key, 2, 10_000, t0).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 1000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 2000).allowed, false);
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 10_001).allowed, true);
});

test("리버스 프록시 환경에서 공개 Origin을 해석해 localhost:8080 유출을 방지한다", () => {
  const railwayHeaders = new Headers({
    "x-forwarded-host": "coslounge-web-production.up.railway.app",
    "x-forwarded-proto": "https",
    host: "localhost:8080",
  });
  assert.equal(
    resolvePublicOrigin(railwayHeaders, "https://localhost:8080", {
      nodeEnv: "production",
    }),
    "https://coslounge-web-production.up.railway.app"
  );

  const prodFallbackHeaders = new Headers({ host: "localhost:8080" });
  assert.equal(
    resolvePublicOrigin(prodFallbackHeaders, "http://localhost:8080", {
      nodeEnv: "production",
      siteUrl: "https://coslounge.com/",
    }),
    "https://coslounge.com"
  );

  const localDevHeaders = new Headers({ host: "localhost:3000" });
  assert.equal(
    resolvePublicOrigin(localDevHeaders, "http://localhost:3000", {
      nodeEnv: "development",
      siteUrl: "https://coslounge.com",
    }),
    "http://localhost:3000"
  );

  const forgedHeaders = new Headers({
    "x-forwarded-host": "evil.com/path@victim.com",
    "x-forwarded-proto": "https",
  });
  assert.equal(
    resolvePublicOrigin(forgedHeaders, "http://localhost:8080", {
      nodeEnv: "production",
      siteUrl: "https://coslounge.com",
    }),
    "https://coslounge.com"
  );
});
