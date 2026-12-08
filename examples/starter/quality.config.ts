import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	exceptions: [
		{
			files: ["src/test-support/bootPage.ts"],
			reason:
				"The boot story runs index.html's inline scripts as the browser would before the bundle loads, and happy-dom does not evaluate scripts by default.",
			rules: ["biome/lint/nursery/noImpliedEval"],
		},
	],
});
