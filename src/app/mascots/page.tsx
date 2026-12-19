import { publicPageMetadata } from "@/lib/share-metadata";
import { MascotAlbum } from "./MascotAlbum";

export const metadata = publicPageMetadata({
  title: "코아와 라온",
  description: "코스라운지의 마스코트, 코스어 코아와 사진사 라온의 일러스트 모음.",
  path: "/mascots",
});

export default function MascotsPage() {
  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="page-heading">코아와 라온</h1>
      <p className="mt-2 mb-6 text-[var(--sub)] text-sm sm:text-base">
        코스라운지의 두 마스코트, 코스어 코아와 사진사 라온의 하루를 만나보세요.
      </p>
      <MascotAlbum />
    </section>
  );
}
