import type { ProCategory } from "./types";
import type { xAccounts } from "./x-directory";

type Listing = {
  name: string;
  source: string;
  url: string;
  category: ProCategory;
  service: string;
  handle?: string;
  notice?: string;
};

// Public commissions and portfolios, not member records. Keep only one link per shop.
export const publicListings: readonly Listing[] = [
  { name: "BLURSH", source: "크몽", category: "makeup", service: "행사·촬영 특수분장·페이스페인팅",
    url: "https://kmong.com/gig/409149" },
  { name: "김지운", source: "숨고", category: "makeup", service: "캐릭터 메이크업·상처 분장",
    url: "https://soomgo.com/profile/users/2989132" },
  { name: "모노 페이스페인팅", source: "숨고", category: "makeup", service: "서울·경기 캐릭터 분장·페이스페인팅",
    url: "https://soomgo.com/portfolio/detail/69083e91bc65844bee9350d8" },
  { name: "장미", source: "숨고", category: "makeup", service: "촬영·공연용 크리처 특수분장",
    url: "https://soomgo.com/profile/users/15940204" },
  { name: "히히", source: "잡고", category: "makeup", service: "코스프레 메이크업·특수분장",
    url: "https://www.jobgo.ac/bbs/item_view.php?idx=482" },
  { name: "베라벨라", source: "Gangnam Finds", category: "makeup", service: "압구정 아이돌·코스프레 메이크업",
    url: "https://gangnamfinds.com/ko/place/berabelra" },
  { name: "개다", source: "모카", category: "photo", service: "대구 주야간 콘셉트·코스프레 촬영",
    url: "https://moca.photo/%40gaedadada" },
  { name: "모글", source: "모카", category: "photo", service: "서울 코스프레 촬영",
    url: "https://moca.photo/%40mogle" },
  { name: "포라", source: "크레페", category: "photo", service: "코스프레·콘셉트 촬영",
    url: "https://crepe.cm/ko/%40fora_picture/vz3s01jr" },
  { name: "햄깅", source: "크레페", category: "photo", service: "코스프레 촬영",
    url: "https://crepe.cm/ko/%40Hemging/5k60vtl" },
  { name: "소란", source: "포스타입", category: "photo", service: "중부권 장르 한정 촬영 안내",
    url: "https://www.postype.com/%40gonggi/post/14271006" },
  { name: "소다 스튜디오", source: "Cosly", category: "photo", service: "서울 송파 스튜디오·사진사 대행 촬영",
    url: "https://cosly.link/std/cmrcvibz4000701onhgljay9y" },
  { name: "Drugby", source: "크몽", category: "photo", service: "코스프레 프로필 촬영",
    url: "https://kmong.com/gig/477029" },
  { name: "정제제", source: "크몽", category: "photo", service: "아이폰 스냅·코스프레 촬영",
    url: "https://kmong.com/gig/725243" },
  { name: "KASHA Photos", source: "공식 사이트", category: "photo", service: "코스프레 촬영·보정",
    url: "https://kasha-connection.com/photo-service/" },
  { name: "토라", source: "크레페", category: "photo", service: "코스프레 사진 보정",
    url: "https://crepe.cm/ko/%40Horang_/q300krq" },
  { name: "멍멍따", source: "크레페", category: "photo", service: "인물 사진 보정",
    url: "https://crepe.cm/ko/%40Chuuuu2/p4b0g0t" },
  { name: "뿡자", source: "크레페", category: "photo", service: "인물 사진 보정",
    url: "https://crepe.cm/ko/%40BBungJa/ux2i0w7c" },
  { name: "그레시아", source: "크레페", category: "photo", service: "코스프레 사진 보정",
    url: "https://crepe.cm/ko/%40grsa/ab00goz" },
  { name: "PANYA", source: "크레페", category: "photo", service: "인물 사진 보정",
    url: "https://crepe.cm/ko/%40ppanyaa/hk1u109s5" },
  { name: "FILL 포토", source: "숨고", category: "photo", service: "팀코 사진 보정·홍보물 편집",
    url: "https://soomgo.com/portfolio/detail/6b0d0a9ec030c43208fe5432" },
  { name: "챠챠형", source: "크몽", category: "photo", service: "코스프레 사진 보정·피부 톤 교정",
    url: "https://kmong.com/%40%EC%B1%A0%EC%B1%A0%ED%98%95" },
  { name: "해룬HR", source: "크몽", category: "photo", service: "스냅·코스프레 사진 보정",
    url: "https://kmong.com/gig/524629" },
  { name: "ANdesignphoto", source: "크몽", category: "photo", service: "인물 보정·의상 합성",
    url: "https://kmong.com/gig/675489" },
  { name: "studioNINI", source: "크몽", category: "photo", service: "단체·코스프레 사진 보정",
    url: "https://kmong.com/gig/733402" },
  { name: "은하제마누라", source: "번개장터", category: "wig", service: "가발 지짐·스프레이 세팅·힐링",
    url: "https://m.bunjang.co.kr/products/432875497" },
  { name: "MaZEt", source: "번개장터", category: "wig", service: "가닥 세팅·장발 가발",
    url: "https://m.bunjang.co.kr/products/457432189" },
  { name: "먀낭", source: "번개장터", category: "wig", service: "가발 세팅·전체 지짐·구매 대행",
    url: "https://m.bunjang.co.kr/products/443839206" },
  { name: "키티냠냠", source: "번개장터", category: "wig", service: "철사·헤어라인 본드 세팅",
    url: "https://m.bunjang.co.kr/products/431947538" },
  { name: "코냥냐", source: "번개장터", category: "wig", service: "캐릭터 가발 세팅",
    url: "https://m.bunjang.co.kr/products/438028148" },
  { name: "짝돌", source: "번개장터", category: "wig", service: "단발·장발 가발 세팅·지짐",
    url: "https://m.bunjang.co.kr/products/452218182" },
  { name: "저능함의최대치", source: "번개장터", category: "wig", service: "캐릭터 가발 기본 세팅",
    url: "https://m.bunjang.co.kr/products/445972605" },
  { name: "소개글필독해주긔", source: "번개장터", category: "wig", service: "전체 지짐·웨이브 세팅",
    url: "https://m.bunjang.co.kr/products/441233163" },
  { name: "신케켁", source: "번개장터", category: "wig", service: "숏컷·단발·장발 세팅 및 힐링",
    url: "https://m.bunjang.co.kr/products/374016007" },
  { name: "먝어", source: "번개장터", category: "wig", service: "요이땅 가발 세팅·전체 지짐",
    url: "https://m.bunjang.co.kr/products/437655392" },
  { name: "상점소개꼭확인하세요", source: "번개장터", category: "wig", service: "가발 기본 세팅·힐링",
    url: "https://m.bunjang.co.kr/products/437371831" },
  { name: "아기깔난쿨거래", source: "번개장터", category: "wig", service: "가발 세팅·달비·가르마",
    url: "https://m.bunjang.co.kr/products/431163579" },
  { name: "내토스잔액156원2", source: "번개장터", category: "wig", service: "코스프레 가발 세팅",
    url: "https://m.bunjang.co.kr/products/418188120" },
  { name: "심파티", source: "숨고", category: "craft", service: "코스프레·무대 의상 제작",
    url: "https://soomgo.com/portfolio/detail/69086a98d16fbb3fbe988e6c" },
  { name: "공기덩어리", source: "숨고", category: "craft", service: "체인소맨 코스프레 소품 맞춤 제작",
    url: "https://soomgo.com/portfolio/detail/69086a6fd16fbb3fbe982929" },
  { name: "홀리 코스프레 제작공방", source: "숨고", category: "craft", service: "소품 3D 프린팅·후가공",
    url: "https://soomgo.com/portfolio/detail/69086bb2d16fbb3fbe9aefc2" },
  { name: "차미영 맞춤의류제작", source: "숨고", category: "craft", service: "무대·코스프레 의상 제작",
    url: "https://soomgo.com/portfolio/detail/690868f9d16fbb3fbe94a199" },
  { name: "마리소아", source: "크몽", category: "craft", service: "코스프레 의상·단체복 제작",
    url: "https://kmong.com/%40%EB%A7%88%EB%A6%AC%EC%86%8C%EC%95%84" },
  { name: "위쿠", source: "크몽", category: "craft", service: "특수 소재·무대·코스프레 의상 제작",
    url: "https://kmong.com/gig/828540" },
  { name: "가치가쟈", source: "크몽", category: "craft", service: "코스프레 소품·장비 설계 포트폴리오",
    url: "https://kmong.com/portfolio/view/262244" },
  { name: "비디아워크샵", source: "크몽", category: "craft", service: "소품 3D 모델링·출력",
    url: "https://kmong.com/gig/656649" },
  { name: "디마인드", source: "크몽", category: "craft", service: "소품 3D 프린팅·후가공",
    url: "https://kmong.com/gig/721958" },
  { name: "STL메이커", source: "숨고", category: "craft", service: "LED 기믹·코스프레 소품 제작",
    url: "https://soomgo.com/profile/users/108936" },
  { name: "온림 ONLIM", source: "숨고", category: "craft", service: "코스프레 소품 3D 프린팅",
    url: "https://soomgo.com/profile/users/8241616" },
  { name: "압생트 의상제작", source: "숨고", category: "craft", service: "캐릭터 의상·제복 맞춤 제작",
    url: "https://soomgo.com/profile/users/19291176" },
  { name: "코스하는편돌이", source: "번개장터", category: "craft", service: "3D 프린팅·EVA 폼 소품 제작",
    url: "https://m.bunjang.co.kr/products/447863507" },
  { name: "오레오코스프레샵", source: "번개장터", category: "craft", service: "캐릭터 뿔 소품 주문 제작",
    url: "https://m.bunjang.co.kr/products/447268610" },
  { name: "로클로젯", source: "공식 사이트", category: "craft", service: "기업 의뢰 전용 · 코스프레 의상·소품 제작",
    url: "https://rocloset.com/" },
  { name: "NNNN COMPANY", source: "공식 사이트", category: "craft", service: "코스프레 의상 제작·유료 견적",
    url: "https://nnnn.company/goods/view?no=45" },
];

export function directoryFor(category: ProCategory, accounts: typeof xAccounts): Listing[] {
  const links = publicListings.filter((item) => item.category === category);
  for (const { name, handle, work, notice } of accounts) {
    const service = work[category];
    if (service) {
      links.push({ category, name, service, source: "X", handle, notice, url: `https://x.com/${handle}` });
    }
  }
  return links.sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

export const specialties: Partial<Record<ProCategory, string[]>> = {
  craft: ["의상", "소품"],
  photo: ["촬영", "보정"],
};

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/\s/g, "");
}

export function filterListings(
  listings: Listing[], query = "", specialty = "", source = ""
) {
  const term = normalize(query).replace(/^@/, "");
  return listings.filter((item) => {
    if (source && source !== item.source) return false;
    if (specialty && !item.service.includes(specialty)) return false;
    return [item.name, item.handle ?? "", item.service, item.source]
      .some((field) => normalize(field).includes(term));
  });
}

// Interleave fields to keep a mix of specialties on the first screen.
export function homeDirectory(accounts: typeof xAccounts, query: string, labels: Record<ProCategory, string>) {
  const term = normalize(query);
  const groups = (Object.keys(labels) as ProCategory[]).map(category => {
    const links = directoryFor(category, accounts);
    return normalize(labels[category]).includes(term) ? links : filterListings(links, query);
  });
  const unique = new Map<string, Listing>();
  for (let i = 0; i < Math.max(...groups.map(group => group.length)); i++) {
    for (const group of groups) {
      const item = group[i];
      if (item && !unique.has(item.url)) unique.set(item.url, item);
    }
  }
  return [...unique.values()];
}
