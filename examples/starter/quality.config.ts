import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	entries: [
		// Feature modules build their stories on these foundation kits; an app created with --minimal has no feature module yet.
		"src/test-support/accountDeletion.ts",
		"src/test-support/answers.ts",
	],
});
