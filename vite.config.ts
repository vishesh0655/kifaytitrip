import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

export default defineConfig(({ command, mode }) => ({
  base: mode === "pages" ? "/kifaytitrip/" : "/",
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwind(),
    tanstackStart({
      server: { entry: "server" },
      ...(mode === "pages" && {
        pages: ["/", "/planner", "/privacy", "/terms"].map((path) => ({ path })),
        prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false, failOnError: true },
      }),
    }),
    react(),
    command === "build" && mode !== "pages" && nitro(),
  ],
}));
