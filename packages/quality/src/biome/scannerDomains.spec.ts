import { expect } from "vitest";
import { SCANNER_RULES } from "#biome/scannerRules.ts";
import { biomeStory } from "#test/biomeStory.ts";

// Biome explains one rule per process, so this asks it about each of its several hundred rules.
biomeStory.it(
	"the rules a fast run turns off for want of Biome's project scanner are exactly the installed Biome's project and types rules",
	[],
	function* ({ listsScannerRules }) {
		const rules = yield* listsScannerRules();

		expect([...SCANNER_RULES].toSorted((left, right) => left.localeCompare(right))).toStrictEqual(
			rules.toSorted((left, right) => left.localeCompare(right)),
		);
	},
);
