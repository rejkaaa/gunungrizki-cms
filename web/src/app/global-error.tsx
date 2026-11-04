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
      <body style={{ margin: 0, minHeight: "100vh", background: "#f2f3f0", color: "#202725", fontFamily: "Arial, sans-serif" }}>
        <main style={{ boxSizing: "border-box", width: "min(100% - 40px, 680px)", margin: "0 auto", padding: "20vh 0", textAlign: "center" }}>
          <p style={{ color: "#646d69", fontFamily: "monospace", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase" }}>PT BPR Gunung Rizki Pusaka Utama</p>
          <h1 style={{ margin: "24px 0 0", fontFamily: "Georgia, serif", fontSize: "clamp(36px, 7vw, 64px)", fontWeight: 500, letterSpacing: "-0.04em", lineHeight: 1.05 }}>Situs sedang tidak dapat diakses.</h1>
          <p style={{ margin: "18px auto 0", maxWidth: 480, color: "#646d69", lineHeight: 1.7 }}>Terjadi gangguan sementara. Silakan coba kembali beberapa saat lagi.</p>
          <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 12, marginTop: 32 }}>
            <button onClick={reset} style={{ minHeight: 44, border: 0, background: "#18302f", color: "#fff", padding: "0 20px", fontSize: 13, cursor: "pointer" }}>Coba lagi</button>
            <a href="/" style={{ display: "inline-flex", minHeight: 44, alignItems: "center", border: "1px solid #aeb7b3", color: "#202725", padding: "0 20px", fontSize: 13, textDecoration: "none" }}>Kembali ke beranda</a>
          </div>
        </main>
      </body>
    </html>
  );
}
