import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	entries: [
		// The deployment kit spawns this script by path, so no import reaches it.
		"src/test-support/deployApplication.ts",
		// Feature modules build their stories on these foundation kits; an app created with --minimal has no feature module yet.
		"src/test-support/accountDeletion.ts",
		"src/test-support/answers.ts",
		"src/test-support/deploymentProcesses.ts",
		"src/test-support/stylesheets.ts",
	],
	exceptions: [
		{
			files: ["src/test-support/bootPage.ts"],
			reason:
				"The boot story runs index.html's inline scripts as the browser would before the bundle loads, and happy-dom does not evaluate scripts by default.",
			rules: ["biome/lint/nursery/noImpliedEval"],
		},
	],
});
