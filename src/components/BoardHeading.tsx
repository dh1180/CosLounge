import Image from "next/image";
import { mascotImage, type Illustration } from "@/lib/mascots";

export function BoardHeading({ art, children }: {
  art: Illustration;
  children: React.ReactNode;
}) {
  return (
    <div className="board-heading">
      <div className="heading-art" data-art={art} aria-hidden="true">
        <Image src={mascotImage(art)} alt="" fill />
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
