import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { drawnTwice } from "@shivaedev/quality/drawnTwice.ts";

const test = testProjects();
// The stories of the phone around an app's page, once more for the app drawn with Effect UI.
const SHELL_STORIES = ["aroundPage", "developmentBuild", "nativeStart", "notifications", "phoneShell"];
for (const project of test.projects ?? []) {
	if (typeof project === "object" && "test" in project && project.test?.name === "dom") {
		project.test.environment = fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts"));
	}
}

export default defineConfig({
	resolve: { conditions: ["@shivaedev/source", "module", "browser", "development|production"] },
	ssr: { resolve: { conditions: ["@shivaedev/source", "node", "development|production"] } },
	test: drawnTwice(test, SHELL_STORIES, ["notifications/*"]),
});
