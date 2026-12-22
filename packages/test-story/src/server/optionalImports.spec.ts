import { expect } from "vitest";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a kit and the unused React, browser, DOM and OTLP entry points load without their engines or a package barrel",
	[],
	function* ({ results, run }) {
		yield* run("optionalImportStories", { guardImports: true });

		expect(yield* results()).toStrictEqual(["Integrations Story: collects unused integrations: passed"]);
	},
);
