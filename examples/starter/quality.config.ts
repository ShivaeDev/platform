import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	entries: [
		// The build finds this module by its path and renders the public pages with it.
		"src/client/prerender.ts",
		// Feature modules build their stories on this foundation kit; an app created with --minimal has no feature module yet.
		"src/test-support/appScreen.tsx",
	],
});
