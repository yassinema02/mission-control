import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      ignored: [
        "**/convex/tsconfig.json",
        "**/convex/_generated/**",
        "**/.env.local",
        "**/agents/**",
        "**/daemon/**",
      ],
    },
  },
});
