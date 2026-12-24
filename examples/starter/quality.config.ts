import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	entries: [
		// Feature modules build their stories on this foundation kit; an app created with --minimal has no feature module yet.
		"src/test-support/appScreen.tsx",
	],
});
