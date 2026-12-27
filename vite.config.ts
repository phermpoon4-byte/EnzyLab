import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  resolve: {
    alias: {
      "3dmol": fileURLToPath(
        new URL("./node_modules/3dmol/build/3Dmol.es6-min.js", import.meta.url),
      ),
    },
  },
  base: "./",
  optimizeDeps: {
    exclude: ["@react-three/fiber", "3dmol"],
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
        id = id.replace(/\\/g, "/");
        // EnzyLab passes functions only. Disable 3Dmol's optional string
        // callback evaluator to keep dynamic code out of the viewer bundle.
        if (id.endsWith("/3dmol/build/3Dmol.es6-min.js")) {
          return code.replace('eval("("+callback+")")', "undefined");
        }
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
    chunkSizeWarningLimit: 650, // Independently loaded 3Dmol viewer
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          id = id.replace(/\\/g, "/");
          if (id.includes("/node_modules/3dmol/")) return "3dmol";
          if (id.includes("/three/build/three.core")) return "three-core";
          if (id.includes("/three/build/three.module")) return "three-renderer";
          if (id.includes("/katex/dist/") && /\.m?js$/.test(id)) return "math";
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
