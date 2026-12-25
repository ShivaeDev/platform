import { expect } from "vitest";
import { registryUnavailable, releasesCreateApp, starterPins } from "#package-check/test-support/starterPins.ts";

starterPins.it(
	"the packed starter takes what the next release changes or npm may not serve yet from the workspace, and every other pin from npm, as a new app will",
	[],
	function* ({ takesFromWorkspace }) {
		expect(yield* takesFromWorkspace()).toStrictEqual(["changed", "just-released", "new", "released", "uses-changed", "uses-released"]);
	},
);

starterPins.it(
	"a commit that releases create-app leaves pending changesets out, because the app it publishes cannot install them",
	[releasesCreateApp],
	function* ({ takesFromWorkspace }) {
		expect(yield* takesFromWorkspace()).toStrictEqual(["changed", "just-released", "new", "released"]);
	},
);

starterPins.it(
	"the packed starter fails while npm is down instead of taking every pin from the workspace",
	[registryUnavailable],
	function* ({ takesFromWorkspace }) {
		expect(yield* takesFromWorkspace()).toContain("failed with HTTP 503");
	},
);
