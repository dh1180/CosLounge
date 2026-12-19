import type { ProCategory } from "./types";

// Curated outbound links only. Do not create member records or infer availability.
type XAccount = {
  handle: string;
  name: string;
  work: Partial<Record<ProCategory, string>>;
};

export const xAccounts: readonly XAccount[] = [
  { handle: "ttabi_0", name: "가발 세팅 커미션", work: { wig: "가발 세팅·복원" } },
  { handle: "gony_photo", name: "고니포토", work: { photo: "코스프레·스냅 촬영" } },
  { handle: "cumokushop", name: "금옥샵", work: { craft: "귀·꼬리 소품" } },
  { handle: "kiroel", name: "기로엘", work: { photo: "주말·휴일 촬영" } },
  { handle: "kkinttae", name: "눈썹에 낀 때", work: { makeup: "행사·출장 메이크업" } },
  { handle: "Daraklab_shop", name: "다락LAB", work: { craft: "의상·소품 제작 및 수리" } },
  { handle: "doowarf_Works", name: "두워프 소품제작소", work: { craft: "소품 제작" } },
  { handle: "pb_drug", name: "드러그", work: { photo: "코스프레 촬영" } },
  { handle: "LomanWorks0122", name: "로만웍스", work: { craft: "3D 프린팅·가면·무기 소품" } },
  { handle: "ryunjs_camera", name: "명륜(사)진사", work: { photo: "야외·스튜디오 촬영" } },
  { handle: "momostylewig", name: "모모샵", work: { wig: "가발 세팅" } },
  { handle: "ye_sally_cos", name: "모찌슬이", work: { craft: "의상·소품 제작 및 수선" } },
  { handle: "moho_cos", name: "모호", work: { makeup: "행사 메이크업·페이스페인팅" } },
  { handle: "MOHO_setting", name: "모호", work: { wig: "가발 세팅" } },
  { handle: "mong_00_2", name: "몽냥몽냥", work: { wig: "가발 세팅" } },
  { handle: "Mikiyna_5460", name: "미키나", work: { makeup: "메이크업", wig: "가발 커미션" } },
  { handle: "backme_c0s", name: "백미", work: { makeup: "킨텍스 행사 메이크업" } },
  { handle: "bakya_cos", name: "백야 · 바캬샵", work: { wig: "가발 세팅" } },
  { handle: "SALON_DE_Hwa", name: "백화", work: { makeup: "메이크업", wig: "가발 세팅" } },
  { handle: "weissere_wiesel", name: "벨레", work: { makeup: "수도권 메이크업" } },
  { handle: "divetoglay", name: "삼장", work: { photo: "중부권 개인 촬영" } },
  { handle: "wormwood_yes", name: "샤샤샵", work: { wig: "가발 세팅" } },
  { handle: "i_mtem_", name: "아임템샵", work: { craft: "코스프레 의상 제작" } },
  { handle: "msee0324", name: "아크엔젤", work: { photo: "개인·팀코 촬영" } },
  { handle: "erling_0", name: "에링샵", work: { wig: "단발·숏컷 가발 세팅" } },
  { handle: "ob_sidian__", name: "연월샵", work: { wig: "가발 세팅" } },
  { handle: "0mdtZqbYbcdlLFR", name: "위그매냐", work: { wig: "가발 제작·세팅" } },
  { handle: "yxxkan_photo", name: "유칸", work: { photo: "중부권 코스프레 촬영" } },
  { handle: "multir341", name: "이너", work: { photo: "코스프레 촬영" } },
  { handle: "intoahr_p", name: "이룬", work: { photo: "콘셉트·코스프레 촬영" } },
  { handle: "photojong", name: "종철", work: { photo: "코스프레 촬영" } },
  { handle: "j1n_q2", name: "진", work: { makeup: "코스프레 메이크업" } },
  { handle: "chungyul_camera", name: "청율", work: { photo: "코스프레 촬영" } },
  { handle: "wolf_cospic_s2", name: "카미쌤", work: { photo: "서울·경기 행사·스튜디오 촬영" } },
  { handle: "whi1237", name: "카알못사진사", work: { photo: "남부권 디지털·필름 촬영" } },
  { handle: "kanchoshop", name: "칸초샵", work: { makeup: "메이크업", wig: "가발 세팅", craft: "의상·소품 제작" } },
  { handle: "conori_shop", name: "코노리", work: { wig: "가발 세팅·구매 대행" } },
  { handle: "wigtemppu", name: "튀김집", work: { wig: "가발 세팅" } },
  { handle: "Dress_Tmc", name: "티밍클", work: { craft: "무대의상·맞춤 제작" } },
  { handle: "pandaneko_cos", name: "판다네코", work: { craft: "의상 수선·장신구 소품" } },
  { handle: "fomfomShop", name: "폼폼샵", work: { craft: "무기·갑주·장신구 소품" } },
  { handle: "fluorine_9_cos", name: "플루오린", work: { wig: "가발 세팅" } },
  { handle: "skull_wigshop", name: "해골샵", work: { wig: "가발 세팅" } },
  { handle: "Dline_costume", name: "D:Line 제작소", work: { craft: "의상·소품 제작" } },
  { handle: "deep_eria", name: "Deep eria", work: { craft: "소품·갑주 제작" } },
  { handle: "DADAtheGsharp", name: "G# 다다", work: { craft: "의상 제작" } },
  { handle: "lmkisarang", name: "Greeda_Mingky", work: { photo: "코스프레·인물 촬영" } },
  { handle: "linze_03", name: "Lz샵", work: { wig: "가발 세팅" } },
  { handle: "MetviPhoto", name: "Metvi", work: { photo: "스튜디오·코스프레 촬영" } },
  { handle: "Pro_phannity", name: "Phan", work: { makeup: "행사 메이크업·특수분장" } },
  { handle: "RVcoscos", name: "RVCOS", work: { craft: "맞춤 의상 제작" } },
  { handle: "tak3_b", name: "T샵", work: { makeup: "행사 메이크업", wig: "가발 세팅" } },
];

export const xSearchTerms: Record<ProCategory, string> = {
  makeup: "(#메쿠사 OR #메이크업해드립니다) -filter:retweets",
  photo: "코스프레 (촬영문의 OR 촬영모집 OR 촬영합니다) -filter:retweets",
  wig: "(가발세팅 OR 가발셋팅) (커미션 OR 예약 OR 문의) -filter:retweets",
  craft: "코스프레 (의상 OR 소품) (수주 OR 제작문의 OR 수주샵) -filter:retweets",
};

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/\s/g, "");
}

export function findXAccounts(category: ProCategory, query = "", specialty = "") {
  const term = normalize(query).replace(/^@/, "");
  return xAccounts.filter(({ name, handle, work }) => {
    const service = work[category];
    if (!service || !service.includes(specialty)) return false;
    return [name, handle, service].some((field) => normalize(field).includes(term));
  });
}
