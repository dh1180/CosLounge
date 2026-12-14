-- ============================================================================
-- 코스라운지 (CosLounge) 국내 공식 코스프레 행사 초기 시드 (Idempotent)
-- schema.sql 실행 후 Supabase SQL Editor에서 실행합니다.
-- ============================================================================

insert into public.events (
  slug, title, short_name, start_date, end_date, date_label,
  venue, region, accent_gradient, tags, organizer, official_url,
  ticket_info, cosplay_guide
)
values
  (
    'ev-cw-341', '제341회 코믹월드 일산 (회지테마전)', '1월 서코',
    '2027-01-09', '2027-01-10', '01.09(토) ~ 01.10(일)',
    '일산 킨텍스', '서울/수도권', 'from-indigo-600 to-blue-500',
    array['코믹월드', '공식일정'], '코믹월드', 'https://comicw.net/booth',
    '예매 일정과 입장 방법은 주최 측 공지를 확인하세요.', '촬영 구역과 소품 반입 기준은 행사별 공지를 확인하세요.'
  ),
  (
    'ev-cw-342', '제342회 코믹월드 수원', '2월 수원코믹',
    '2027-02-13', '2027-02-14', '02.13(토) ~ 02.14(일)',
    '수원메쎄 전관', '서울/수도권', 'from-indigo-600 to-blue-500',
    array['코믹월드', '공식일정'], '코믹월드', 'https://comicw.net/booth',
    '예매 일정과 입장 방법은 주최 측 공지를 확인하세요.', '촬영 구역과 소품 반입 기준은 행사별 공지를 확인하세요.'
  ),
  (
    'ev-illustar-15', '일러스타 페스 15', '2월 일페',
    '2027-02-13', '2027-02-14', '02.13(토) ~ 02.14(일)',
    '일산 킨텍스 제2전시장', '서울/수도권', 'from-indigo-600 to-blue-500',
    array['일러스타 페스', '공식일정'], '일러스타 페스', 'https://illustar.net/notice/Wb5O42ne',
    '예매 일정과 입장 방법은 주최 측 공지를 확인하세요.', '촬영 구역과 소품 반입 기준은 행사별 공지를 확인하세요.'
  ),
  (
    'ev-cw-343', '제343회 코믹월드 부산', '2월 부코',
    '2027-02-27', '2027-02-28', '02.27(토) ~ 02.28(일)',
    '부산 벡스코', '부산/경남', 'from-indigo-600 to-blue-500',
    array['코믹월드', '공식일정'], '코믹월드', 'https://comicw.net/booth',
    '예매 일정과 입장 방법은 주최 측 공지를 확인하세요.', '촬영 구역과 소품 반입 기준은 행사별 공지를 확인하세요.'
  ),
  (
    'ev-cw-344', '제344회 코믹월드 일산 (밀리터리테마전)', '3월 서코',
    '2027-03-20', '2027-03-21', '03.20(토) ~ 03.21(일)',
    '일산 킨텍스', '서울/수도권', 'from-indigo-600 to-blue-500',
    array['코믹월드', '공식일정'], '코믹월드', 'https://comicw.net/booth',
    '예매 일정과 입장 방법은 주최 측 공지를 확인하세요.', '촬영 구역과 소품 반입 기준은 행사별 공지를 확인하세요.'
  )
on conflict (slug) do update
set
  title = excluded.title,
  short_name = excluded.short_name,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  date_label = excluded.date_label,
  venue = excluded.venue,
  region = excluded.region,
  tags = excluded.tags,
  organizer = excluded.organizer,
  official_url = excluded.official_url,
  ticket_info = excluded.ticket_info,
  cosplay_guide = excluded.cosplay_guide,
  updated_at = now();
