import type { ProCategory } from "./types";

export const illustrations = {
  atrium: "행사장에서 브이를 그리는 코아와 라온",
  cafe: "카페에서 함께 태블릿을 보는 두 사람",
  team: "경기장에서 손을 흔드는 코아와 라온",
  craft: "직접 만든 은빛 장식을 보여주는 라온",
  photo: "카메라를 든 라온",
  wig: "민트색 가발을 손질하는 코아",
  makeup: "화장대 앞에서 준비하는 코아",
  busan: "부산 바닷가에서 활짝 웃는 코아",
  field: "초록빛 숲을 배경으로 선 라온",
  guide: "행사 부스 앞에서 수첩을 든 라온",
  winter: "눈 내리는 한옥 앞에서 윙크하는 코아",
  together: "어깨를 맞댄 코아와 라온",
  coa: "별 귀걸이와 분홍빛 포니테일의 코아",
  raon: "푸른색 브릿지와 검은 단발의 라온",
  hall: "유리 지붕 아래의 라온",
  portrait: "카메라를 목에 건 라온",
};

export type Illustration = keyof typeof illustrations;

export function mascotImage(key: Illustration) {
  return `/images/mascots/${key}.webp`;
}

// Earlier profiles stored the site's default cover as a literal path.
export function proCover(category: ProCategory, cover?: string | null) {
  return !cover || cover === `/images/pro-${category}.jpg` ? mascotImage(category) : cover;
}
