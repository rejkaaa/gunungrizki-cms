"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "96px 16px",
          textAlign: "center",
          color: "#1e293b",
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>
          Situs sedang tidak dapat diakses
        </h1>
        <p style={{ marginTop: 12, color: "#475569" }}>
          Kami sedang memperbaikinya. Silahkan coba beberapa saat lagi.
        </p>
        <button
          onClick={reset}
          style={{
            marginTop: 32,
            padding: "10px 20px",
            borderRadius: 6,
            border: "none",
            background: "#0369a1",
            color: "#fff",
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Coba Lagi
        </button>
      </body>
    </html>
  );
}
