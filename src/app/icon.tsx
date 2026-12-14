import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <svg
      width={size.width}
      height={size.height}
      viewBox="-2 -8 46 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M20 8C11-2-2 12 6 23C12 31 20 23 24 16C30 5 39 7 39 17C39 25 31 29 25 24"
        stroke="#3065ff"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path d="M26 1v9M21.5 5.5h9" stroke="#3065ff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>,
    size
  );
}
