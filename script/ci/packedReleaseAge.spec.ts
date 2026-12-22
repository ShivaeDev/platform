import { expect } from "vitest";
import { packedReleaseAge } from "#ci/test-support/packedReleaseAge.ts";

packedReleaseAge.it(
	"a release check installs versions older than a week, and the lowest younger one only where a dependency leaves no other choice",
	[],
	function* ({ checks, installed }) {
		yield* checks();

		expect(yield* installed()).toStrictEqual({ fresh: "1.0.2", mature: "1.0.1", parent: "1.1.0" });
	},
);
