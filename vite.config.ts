import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (id.includes("/three/build/three.core")) return "three-core";
          if (id.includes("/three/build/three.module")) return "three-renderer";
          if (id.includes("/katex/dist/") && id.endsWith(".js")) return "math";
          if (id.includes("/recharts/")) return "recharts";
          if (
            id.includes("/react-dom/") ||
            id.includes("/node_modules/react/") ||
            id.includes("/scheduler/")
          )
            return "react";
        },
      },
    },
  },
});
