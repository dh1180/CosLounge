"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageLightbox } from "@/components/ImageLightbox";
import { illustrations, mascotImage, type Illustration } from "@/lib/mascots";

const photos = (Object.keys(illustrations) as Illustration[]).map(key => ({
  imageUrl: mascotImage(key),
  title: illustrations[key],
  portrait: ["coa", "raon", "hall", "portrait"].includes(key),
}));

export function MascotAlbum() {
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <>
      <div className="mascot-album">
        {photos.map(({ imageUrl, title, portrait }, index) => (
          <button type="button" key={imageUrl} onClick={() => setSelected(index)}
            className={portrait ? "vertical" : undefined} aria-label={title + " 크게 보기"}>
            <Image src={imageUrl} alt={title} width={portrait ? 832 : 1216} height={portrait ? 1216 : 832} />
          </button>
        ))}
      </div>
      {selected !== null && (
        <ImageLightbox items={photos} index={selected} onChangeIndex={setSelected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}
