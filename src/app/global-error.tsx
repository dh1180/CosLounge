"use client";

import React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fafafa",
          color: "#141418",
          fontFamily: "Pretendard, -apple-system, BlinkMacSystemFont, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "460px",
            width: "100%",
            backgroundColor: "#ffffff",
            border: "1px solid #e4e4e7",
            borderRadius: "20px",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#2356df",
              marginBottom: "8px",
            }}
          >
            COSLOUNGE SERVICE RECOVERY
          </div>
          <h1 style={{ fontSize: "20px", margin: "0 0 10px" }}>
            서비스 화면을 복구하는 중 문제가 발생했습니다
          </h1>
          <p style={{ fontSize: "14px", color: "#52525b", lineHeight: 1.6 }}>
            일시적인 네트워크 또는 서버 오류일 수 있습니다. 아래 버튼으로 다시 불러와 주세요.
          </p>
          {error.digest && (
            <p style={{ fontSize: "12px", color: "#71717a" }}>
              오류 코드: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "16px",
              padding: "10px 20px",
              borderRadius: "10px",
              border: "none",
              backgroundColor: "#2356df",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            다시 불러오기
          </button>
        </div>
      </body>
    </html>
  );
}
