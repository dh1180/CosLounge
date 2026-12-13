import { INITIAL_EVENTS } from "./mock-data";
import { CosEvent } from "./types";

/**
 * 2026 하반기 ~ 2027년 연중 공식 서브컬처/코스프레 행사 통합 카탈로그
 * (/api/events, /events JSON-LD 구조화 데이터, sitemap 등에서 공통 참조)
 */
export const EXTENDED_OFFICIAL_EVENTS: CosEvent[] = [
  ...INITIAL_EVENTS,
  {
    id: "ev-seoko-07",
    title: "코믹월드 SUMMER 2027 (7월 서코)",
    shortName: "7월 서코",
    startDate: "2027-07-17",
    endDate: "2027-07-18",
    dateLabel: "07.17(토) ~ 07.18(일)",
    venue: "일산 킨텍스 제1전시장",
    region: "서울/수도권",
    accentGradient: "from-rose-500 to-pink-500",
    tags: ["여름시즌", "대형행사", "실내냉방"],
    organizer: "코믹월드",
    officialUrl: "https://www.comicw.co.kr",
    ticketInfo: "사전 예매 권장 · 실내 대기 공간 및 탈의실 운영",
    cosplayGuide: "여름철 두꺼운 의상·갑주 착용 시 수분 보충 및 휴식 공간 활용 권장",
  },
  {
    id: "ev-illfe-08",
    title: "일러스타 페스 16 (8월 일페)",
    shortName: "8월 일페",
    startDate: "2027-08-14",
    endDate: "2027-08-15",
    dateLabel: "08.14(토) ~ 08.15(일)",
    venue: "일산 킨텍스 제2전시장",
    region: "서울/수도권",
    accentGradient: "from-rose-500 to-pink-500",
    tags: ["서브컬처", "여름방학", "포토존"],
    organizer: "일러스타 페스 조직위원회",
    officialUrl: "https://illustar.net",
    ticketInfo: "선행/일반 입장권 온라인 예매 · 전용 포토존 운영",
    cosplayGuide: "통로 점유 촬영 제한, 공식 포토존 및 지정 구역 이용 권장",
  },
  {
    id: "ev-agf-12",
    title: "AGF 2027 (Anime × Game Festival)",
    shortName: "12월 AGF",
    startDate: "2027-12-04",
    endDate: "2027-12-05",
    dateLabel: "12.04(토) ~ 12.05(일)",
    venue: "일산 킨텍스 제1전시장 전관",
    region: "서울/수도권",
    accentGradient: "from-rose-500 to-pink-500",
    tags: ["국내최대", "공식부스", "게임·애니"],
    organizer: "AGF 조직위원회",
    officialUrl: "https://www.agfkorea.com",
    ticketInfo: "사전 예매 매진 주의 · 공식 코스프레 탈의실 및 물품보관 운영",
    cosplayGuide: "대형 공식 부스 혼잡 시간대(11~15시) 대형 소품 이동 주의",
  },
];
