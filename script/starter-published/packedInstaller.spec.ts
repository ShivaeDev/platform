import { expect } from "vitest";
import { installer } from "#starter-published/test-support/installer.ts";

installer.it(
	"however often a generated app installs, its workspace names each packed package once by a portable path and keeps its other settings, and its first commit runs its own hook under a global guard",
	[],
	function* ({ commits, committed, installs, localHookRan, runsSetup }) {
		yield* runsSetup();
		yield* installs();
		yield* commits();

		expect(yield* committed("pnpm-workspace.yaml")).toBe(
			'minimumReleaseAge: 10080\nminimumReleaseAgeStrict: false\npackages: []\n\noverrides:\n  "@fixture/packed": "file:../archives/packed.tgz"\n  effect: 4.0.4\n\ncatalog:\n  "@fixture/packed": 0.9.0\n',
		);
		expect(yield* committed("pnpm-lock.yaml")).toContain("file:../archives/packed.tgz");
		expect(yield* localHookRan()).toBe(true);
	},
);
