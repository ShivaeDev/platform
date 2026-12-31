import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";

const test = testProjects();
for (const project of test.projects ?? []) {
	if (typeof project === "object" && "test" in project && project.test?.name === "dom") {
		project.test.environment = fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts"));
	}
}

// The stories of what an app does before it shows a page of its own, once more for the app drawn with Effect UI.
const SESSION_STORIES = [
	"crashedPages",
	"drafts",
	"deploys",
	"endedSession",
	"failedReads",
	"keptNotes",
	"liveNotes",
	"noteRoutes",
	"notices",
	"reconnecting",
	"refusedCommands",
	"rememberedSession",
	"savingNotes",
	"signingIn",
	"signingOut",
	"switchingPeople",
	"writingNewNotes",
];
const dom = test.projects?.find((project) => typeof project === "object" && "test" in project && project.test?.name === "dom");
if (typeof dom === "object" && "test" in dom && dom.test !== undefined) {
	test.project = [...(Array.isArray(test.project) ? test.project : []), "dom-effect-ui"];
	dom.test.provide = { drawnBy: "react" };
	test.projects?.push({
		...dom,
		test: {
			...dom.test,
			include: SESSION_STORIES.map((name) => `src/${name}.dom.spec.ts`),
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
