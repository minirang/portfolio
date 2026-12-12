import { defineConfig } from "vite";

export default defineConfig({
	build: {
		// three.js lives in its own chunk that the hero loads lazily after first paint.
		chunkSizeWarningLimit: 650,
	},
});
