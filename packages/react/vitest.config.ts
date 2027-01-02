import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { drawnTwice } from "@shivaedev/quality/drawnTwice.ts";

const test = testProjects();
for (const project of test.projects ?? []) {
	if (typeof project === "object" && "test" in project && project.test?.name === "dom") {
		project.test.environment = fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts"));
	}
}

// The stories of what an app does before it shows a page of its own, once more for the app drawn with Effect UI.
const SESSION_STORIES = [
	"changedPassword",
	"crashedPages",
	"drafts",
	"deploys",
	"endedSession",
	"failedReads",
	"keptNotes",
	"liveNotes",
	"marketing",
	"noteRoutes",
	"notices",
	"reconnecting",
	"refusedCommands",
	"rememberedSession",
	"savingNotes",
	"signingIn",
	"signingOut",
	"switchingPeople",
	"theme",
	"writingNewNotes",
];

export default defineConfig({
	resolve: { conditions: ["@shivaedev/source", "module", "browser", "development|production"] },
	ssr: { resolve: { conditions: ["@shivaedev/source", "node", "development|production"] } },
	test: drawnTwice(test, SESSION_STORIES),
});
