import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// Header untuk server dev/preview. Di produksi admin berupa berkas statis, jadi header yang
// sama harus dipasang di web server/hosting-nya (lihat catatan keamanan).
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@public": fileURLToPath(new URL("../web/src", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    headers: securityHeaders,
    fs: {
      allow: [fileURLToPath(new URL("../", import.meta.url))],
    },
  },
  preview: { headers: securityHeaders },
});
