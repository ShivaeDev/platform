import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installer } from "#starter-published/test-support/installer.ts";

installer.it(
	"however often a generated app installs, its workspace names each packed package once by a portable path and keeps its other settings, and its first commit runs its own hook under a global guard",
	[],
	function* ({ commits, committed, installs, localHookRan, runsSetup }) {
		yield* runsSetup();
		yield* installs();
		yield* commits();

		yield* outcomes([
			[
				"workspace file",
				() => committed("pnpm-workspace.yaml"),
				'minimumReleaseAge: 10080\nminimumReleaseAgeStrict: false\npackages: []\n\noverrides:\n  "@fixture/packed": "file:../archives/packed.tgz"\n  effect: 4.0.4\n\ncatalog:\n  "@fixture/packed": 0.9.0\n',
			],
			["lockfile", () => committed("pnpm-lock.yaml"), expect.stringContaining("file:../archives/packed.tgz")],
			["the app's own hook", () => localHookRan(), true],
		]);
	},
);
