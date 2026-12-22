import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApplication, notesTest, project } from "#test/project.ts";

project.it(
	"two vitest runs that start at once through appTestConfig, one rooted at the project and one at src/client, both find the generated wire, read .env.local, run the DOM test without the slow one and leave every generated file up to date",
	[notesApplication(), notesTest()],
	function* ({ generatedFile, runsVitestAtOnce, upToDate }) {
		expect(yield* generatedFile("src/generated/modules/notes/notes.ts")).toBe("missing");
		const passed = {
			ran: [
				"a DOM test renders what a Platform package gives it: passed",
				"a test reads what .env.local sets: passed",
				"the generated notes wire lists the module's operations: passed",
			],
		};

		yield* outcomes([
			["the two runs", () => runsVitestAtOnce("vitest.config.mjs", "vitest.client.config.mjs"), [passed, passed]],
			["generate --check", () => upToDate(), "every generated file is up to date"],
		]);
	},
);
