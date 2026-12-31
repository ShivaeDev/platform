import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	entries: [
		// Feature modules ask through the client and build their stories on the kit; an app created with --minimal has no feature module yet.
		"src/client/api.ts",
		"src/test-support/appScreen.ts",
	],
});
