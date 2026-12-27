# 코스라운지 (CosLounge) 실서비스 런칭 매뉴얼

이 문서는 현재 코드베이스를 **실제 공개 웹 서비스(프로덕션)** 로 배포·연동하기 위한 단계별 체크리스트입니다.
환경 변수를 입력하기 전에는 자동으로 **로컬 프리뷰 모드**로 동작하며, Supabase 환경 변수를 설정하는 즉시 **실제 PostgreSQL DB · 소셜 로그인 · 실시간 1:1 채팅 · 클라우드 이미지 스토리지 모드**로 전환됩니다.

---

## 1단계. Supabase 프로젝트 생성 및 DB 스키마 적용 (약 5분)

1. [Supabase Dashboard](https://supabase.com/dashboard)에서 새 프로젝트 생성
   - **Region:** `Northeast Asia (Seoul) — ap-northeast-2` 권장
2. 좌측 **SQL Editor**에서 아래 두 파일을 순서대로 전체 실행합니다.
   - `supabase/schema.sql` — 18개 테이블, 전 테이블 RLS 보안 정책, 회원가입/매너온도/카운터 자동 트리거, Realtime Publication, `coslounge-media` Storage 버킷 정책 생성
   - `supabase/seed.sql` — 국내 공식 코스프레 행사 8건(서코·일페·부코·디쿠·플엑·AGF) 초기 시드 등록
3. **Project Settings > API**에서 아래 3개 키를 복사해 둡니다.
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 또는 기존 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(서버 전용 — 절대 클라이언트에 노출 금지)*

---

## 2단계. 소셜 로그인 (카카오 · X · Google) OAuth 연동 (약 5~10분)

Supabase **Authentication > URL Configuration**에서 아래를 먼저 등록합니다.
- **Site URL:** `https://coslounge.com` (실제 구매 도메인)
- **Redirect URLs:**
  - `https://coslounge.com/auth/callback`
  - `https://coslounge.com/auth/confirm` *(비밀번호 재설정)*
  - `http://localhost:3000/auth/callback` *(로컬 테스트용)*
  - `http://localhost:3000/auth/confirm` *(로컬 비밀번호 재설정 테스트용)*

그다음 **Authentication > Providers**에서 사용할 소셜 로그인을 활성화합니다.
- **카카오 (Kakao):** [Kakao Developers](https://developers.kakao.com) 앱 생성 → 카카오 로그인 활성화 → 동의항목(닉네임·프로필 사진·이메일) 설정 → Redirect URI에 `https://<PROJECT_REF>.supabase.co/auth/v1/callback` 등록 → Client ID/Secret을 Supabase에 입력
- **X (Twitter):** [X Developer Portal](https://developer.x.com) OAuth 2.0 설정 → Callback URI에 `https://<PROJECT_REF>.supabase.co/auth/v1/callback` 등록 → Client ID/Secret을 Supabase에 입력 (X 로그인 회원은 자동으로 `X 인증` 배지 부여)
- **Google:** [Google Cloud Console](https://console.cloud.google.com) OAuth 2.0 클라이언트 생성 → 승인된 리디렉션 URI에 `https://<PROJECT_REF>.supabase.co/auth/v1/callback` 등록

> 각 OAuth 심사 시 필수 제출 URL은 이미 구현되어 있습니다:
> - 이용약관: `https://coslounge.com/terms`
> - 개인정보처리방침: `https://coslounge.com/privacy`
> - 안전 가이드라인: `https://coslounge.com/guidelines`

---

## 3단계. 이미지 스토리지 설정 (선택 — Cloudflare R2 또는 Supabase Storage)

- **기본값 (추가 설정 없음):** Supabase만 연결하면 자동으로 `coslounge-media` Storage 버킷에 업로드됩니다.
- **트래픽 비용 절감 권장 (Cloudflare R2 — 이그레스 \$0):**
  1. Cloudflare R2에서 버킷 `coslounge-media` 생성 및 커스텀 도메인(예: `https://media.coslounge.com`) 연결
  2. R2 API Token(Object Read & Write) 발급 후 `.env.example`의 `R2_*` 변수 5개를 배포 환경에 입력
  3. `/api/upload`는 `R2_*` 변수가 존재하면 자동으로 Cloudflare R2를 우선 사용합니다.

---

## 4단계. Vercel 배포 및 도메인 연결 (약 5분)

1. [Vercel](https://vercel.com)에서 GitHub 저장소 `dh1180/CosLounge` Import
2. `vercel.json`이 자동으로 **서울 리전(`icn1`)** 및 일일 행사 동기화 Cron을 구성합니다.
3. **Settings > Environment Variables**에 `.env.example`의 값들을 Production 환경으로 등록합니다.
4. **Settings > Domains**에서 커스텀 도메인(예: `coslounge.com`, `www.coslounge.com`) 연결 및 HTTPS 자동 발급 확인

---

## 5단계. 검색엔진(SEO) 등록 및 런칭 최종 점검

1. **헬스체크 확인:** `https://coslounge.com/api/health` 접속 시 아래 응답 확인
   ```json
   {
     "status": "ok",
     "mode": "supabase",
     "storage": "r2",
     "database": "connected"
   }
   ```
2. **Google Search Console:** 메타 태그 인증값을 `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`에 입력 후 재배포 → `https://coslounge.com/sitemap.xml` 제출
3. **네이버 서치어드바이저:** HTML 태그 인증값을 `NEXT_PUBLIC_NAVER_SITE_VERIFICATION`에 입력 후 재배포 → `https://coslounge.com/sitemap.xml` 제출 및 `robots.txt` 수집 검증
4. **오픈 전 기능 스모크 테스트:**
   - 카카오/X/구글 로그인 → `/onboarding` `@아이디` 중복확인 및 가입 완료
   - 팀코 작성·슬롯 상태 변경·모집표 PNG 저장
   - 프로필 사진 원형 크롭 및 포트폴리오 업로드 → 클라우드 URL 저장 확인
   - 1:1 채팅 실시간 메시지 송수신, 매칭 확정 및 매너온도 반영
   - 신고 모달 접수(`/api/reports`) → Supabase `reports` 테이블 기록 확인
   - `/settings`에서 공개 범위 전환, 차단/해제, JSON 내보내기 및 테스트 계정 탈퇴 확인
5. **모니터링 연결(권장):** UptimeRobot 또는 BetterStack에 `GET https://coslounge.com/api/health` 5분 주기 헬스체크 알림 등록
