import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pinnedApp, starterDebt } from "#starter-published/test-support/pinnedApp.ts";

pinnedApp.it(
	"the packed create-app and the app it generates install a package with a pending release from its archive and an unchanged one from npm, and the app then passes",
	[],
	function* ({ generatesAndRunsApp, installedUnchanged }) {
		yield* outcomes([
			["generated app", () => generatesAndRunsApp(), "passed"],
			["unchanged package", () => installedUnchanged(), expect.stringContaining("published on npm")],
		]);
	},
);

pinnedApp.it("a starter with recorded Quality debt fails, so no new app starts with it", [starterDebt], function* ({ generatesAndRunsApp }) {
	expect(yield* generatesAndRunsApp()).toContain("Generated starter records Quality debt in quality-baseline.jsonl");
});
