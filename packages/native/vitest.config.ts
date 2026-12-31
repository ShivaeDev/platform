import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";

const test = testProjects();
// The stories of the phone around an app's page, once more for the app drawn with Effect UI.
const SHELL_STORIES = ["aroundPage", "developmentBuild", "nativeStart", "phoneShell"];
for (const project of test.projects ?? []) {
	if (!(typeof project === "object" && "test" in project && project.test?.name === "dom")) {
		continue;
	}
	project.test.environment = fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts"));
	project.test.provide = { drawnBy: "react" };
	test.project = [...(Array.isArray(test.project) ? test.project : []), "dom-effect-ui"];
	test.projects?.push({
		...project,
		test: {
			...project.test,
			include: SHELL_STORIES.map((name) => `src/${name}.dom.spec.ts`),
			name: "dom-effect-ui",
			provide: { drawnBy: "effect-ui" },
		},
	});
}

export default defineConfig({
	resolve: { conditions: ["@shivaedev/source", "module", "browser", "development|production"] },
	ssr: { resolve: { conditions: ["@shivaedev/source", "node", "development|production"] } },
	test,
});
