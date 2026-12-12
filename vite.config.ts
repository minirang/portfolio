import { defineConfig } from "vite";
import { portfolio } from "./site/plugin.ts";

export default defineConfig({
	plugins: [portfolio()],
	build: {
		// three.js lives in its own chunk that the hero loads after the page is idle.
		chunkSizeWarningLimit: 650,
	},
});
