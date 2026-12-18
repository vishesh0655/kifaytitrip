import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

export default defineConfig(({ command, mode }) => ({
  // Static sites use the public edge endpoints and have no owner session.
  envPrefix: mode === "pages" ? ["VITE_TELEGRAM_NOTE_URL", "VITE_RAZORPAY_KEY_ID"] : "VITE_",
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
