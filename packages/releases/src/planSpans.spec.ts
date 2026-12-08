import { expect } from "@effect/vitest";
import { CORE } from "#test/fixture.ts";
import { changeset } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

workspace.it(
	"planning a release traces its steps under the Releases. prefix and each git call as Command.runCommand",
	[changeset("feature", { [CORE]: "minor" }, "### Added\n\n- `@test/core`: Add a feature.\n")],
	function* ({ planSpanNames }) {
		expect(yield* planSpanNames()).toStrictEqual([
			"Command.runCommand",
			"Releases.computePlan",
			"Releases.decodePackage",
			"Releases.directories",
			"Releases.git",
			"Releases.historyBase",
			"Releases.historyPackage",
			"Releases.nextVersion",
			"Releases.parseVersion",
			"Releases.planRelease",
			"Releases.readChangesets",
			"Releases.readHistory",
			"Releases.readOptional",
			"Releases.readWorkspace",
			"Releases.requestedBumps",
			"Releases.validateDependencies",
			"Releases.validateRequest",
		]);
	},
);

workspace.it(
	"an Effect caller catches a changeset naming an unknown package as ReleaseError",
	[changeset("ghost", { "@test/ghost": "minor" })],
	function* ({ planThroughEffect }) {
		expect(yield* planThroughEffect()).toStrictEqual({
			message: "ghost.md: unknown package @test/ghost; fix the name or move the package under packages/ or examples/.",
			tag: "ReleaseError",
		});
	},
);
