import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingPages, project } from "#test/project.ts";

project.it(
	"while its author develops an app that is also a phone app, the page has the space of a phone's bars, and the page that visitors get has not",
	[marketingPages()],
	function* ({ browserOpensThePage, builds, generatedFile, startsTheDevServer, writes }) {
		yield* writes({ "src/nativeApp.ts": "export const nativeApp = {};\n" });
		yield* outcomes([
			["the build", () => builds(), "built"],
			["the visitors' page", () => generatedFile("dist/index.html"), expect.not.stringContaining("--safe-area-inset-top")],
			["the dev server", () => startsTheDevServer(), "started"],
			["the author's page", () => browserOpensThePage(), expect.stringContaining("--safe-area-inset-top: 40px")],
		]);
	},
);
