import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { baselineStory } from "#test/baselineStory.ts";
import { HELPER_CALL, THROW, typedBoundaryDebt } from "#test/boundaryDebt.ts";
import { branchedFromMain, debtRecorded, shortened, staged } from "#test/debtRecorded.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

baselineStory.it(
	"quality lint refuses a new syntax finding in a file whose baselined count holds only typed findings",
	[typedBoundaryDebt()],
	function* ({ outcome, reads, runs, stdout, writes }) {
		yield* assertThat(yield* reads("quality-baseline.jsonl"), (actual) =>
			actual.toContain('{"path":"src/work.ts","rule":"effect/boundary","count":1,"deep":1}'),
		);

		yield* writes("src/work.ts", HELPER_CALL + THROW);
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["lint", () => outcome(), "rejected"],
				["reason", () => stdout(), expect.stringContaining("src/work.ts is over its baseline: 1 against 0 baselined for its fast half")],
			]),
		);
	},
	CLI_TIMEOUT,
);

baselineStory.it(
	"tightening staged repairs leaves unrelated loose entries in the same shard alone",
	[debtRecorded(), branchedFromMain(), shortened("src/long.ts", 1), staged("src/long.ts"), shortened("src/longer.ts", 5)],
	function* ({ outcome, recorded, runs }) {
		yield* runs("baseline", "tighten", "--staged");

		yield* outcomes([
			["tighten", () => outcome(), "passed"],
			["retained debt", () => recorded(), ["src/longer.ts structure/max-lines 3"]],
		]);
	},
	CLI_TIMEOUT,
);
