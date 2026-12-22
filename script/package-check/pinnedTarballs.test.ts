import { expect } from "vitest";
import { registryUnavailable, releasesCreateApp, starterPins } from "#package-check/test-support/starterPins.ts";

starterPins.it(
	"the packed starter takes what the next release changes or npm cannot serve from the workspace, and every other pin from npm, as a new app will",
	[],
	function* ({ choosesSources }) {
		expect(yield* choosesSources()).toStrictEqual([
			"Installing @fixture/changed@1.0.0 from the workspace archive because dependencies.@fixture/unchanged is 1.0.0 here and absent on npm; peerDependencies.effect is 4.1.1 here and 4.1.0 on npm.",
			"Installing @fixture/listed@1.0.0 from the workspace archive because it is not on npm.",
			"Installing @fixture/new@1.0.0 from the workspace archive because it is not on npm.",
			"Installing @fixture/older@1.0.0 from npm because the pull request builds 1.1.0.",
			"Installing @fixture/outside@1.0.0 from npm because the pull request packs no archive of it.",
			"Installing @fixture/released@1.0.0 from the workspace archive because .changeset/ports.md releases it (minor).",
			"Installing @fixture/unchanged@1.0.0 from npm because nothing pending releases it and its declarations match npm.",
			"Installing @fixture/uses-changed@1.0.0 from the workspace archive because the next release patches it as a dependent of @fixture/changed.",
			"Installing @fixture/uses-released@1.0.0 from the workspace archive because the next release patches it as a dependent of @fixture/released.",
		]);
	},
);

starterPins.it(
	"a commit that releases create-app leaves pending changesets out, because the app it publishes cannot install them",
	[releasesCreateApp],
	function* ({ choosesSources }) {
		expect(yield* choosesSources()).toStrictEqual(
			expect.arrayContaining([
				"This commit releases @shivaedev/create-app@1.1.0, which is not on npm, so pending changesets wait for the next release and select no archives.",
				"Installing @fixture/released@1.0.0 from npm because its version and declarations match npm.",
				"Installing @fixture/uses-released@1.0.0 from npm because its version and declarations match npm.",
			]),
		);
	},
);

starterPins.it(
	"the packed starter fails while npm is down instead of taking every pin from the workspace",
	[registryUnavailable],
	function* ({ choosesSources }) {
		expect(yield* choosesSources()).toStrictEqual([expect.stringContaining("failed with HTTP 503")]);
	},
);
