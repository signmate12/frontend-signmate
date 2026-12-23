import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          background: "linear-gradient(135deg, #115E59 0%, #0F766E 100%)",
          border: "2px solid rgba(94, 234, 212, 0.4)",
        }}
      >
        <svg
          width="38"
          height="38"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M26 13.5V6a3 3 0 0 0-3-3v0a3 3 0 0 0-3 3v2M20 12V3a3 3 0 0 0-3-3v0a3 3 0 0 0-3 3v3M14 12.75V6a3 3 0 0 0-3-3v0a3 3 0 0 0-3 3v12M26 9a3 3 0 1 1 6 0v9a12 12 0 0 1-12 12h-3c-4.2 0-6.75-1.29-8.98-3.51l-5.4-5.4a3 3 0 0 1 4.24-4.24L7.5 22.5"
            stroke="#FAF9F6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
