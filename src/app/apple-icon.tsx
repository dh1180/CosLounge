import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#c81960",
        }}
      >
        <svg
          width="118"
          height="96"
          viewBox="0 0 42 34"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M20 8C11-2-2 12 6 23C12 31 20 23 24 16C30 5 39 7 39 17C39 25 31 29 25 24"
            stroke="#ffffff"
            strokeWidth="5.4"
            strokeLinecap="round"
          />
          <path
            d="M26 1v9M21.5 5.5h9"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
