import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  base: "./",
  optimizeDeps: {
    exclude: ["@react-three/fiber"],
    include: [
      "scheduler",
      "zustand/traditional",
      "use-sync-external-store/shim/with-selector.js",
    ],
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "enzylab-renderer-compatibility",
      enforce: "pre",
      transform(code, id) {
        // Drop legacy webfont duplicates only. KaTeX retains its own WOFF2 faces.
        if (id.includes("/katex/dist/katex.min.css")) {
          return code.replace(
            /,url\(fonts\/KaTeX_[^)]+\.(?:woff|ttf)\) format\("[^"]+"\)/g,
            "",
          );
        }
        // Remove when Fiber ships a Timer-based frame loop.
        if (
          id.includes("/@react-three/fiber/dist/events-") &&
          id.includes(".esm.js") &&
          code.includes("new THREE.Clock()")
        ) {
          return (
            'import {FiberTimer} from "/src/scene3d/FiberTimer.ts";\n' +
            code.replace("new THREE.Clock()", "new FiberTimer()")
          );
        }
      },
    },
  ],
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
