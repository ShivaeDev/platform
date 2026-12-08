import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { acquiredInScope, CLI_TIMEOUT_MS, heldBy, inheritsHolderIdOf, lockPathsFrom, lockStory } from "#test/kit.ts";

for (const { locked, sources } of [
	{ locked: "HEAVY_PROCESS_LOCK", sources: ["HEAVY_PROCESS_LOCK", "HOME"] },
	{ locked: "HOME", sources: ["HOME"] },
] as const) {
	lockStory.it(
		`a child joins build's acquired hold at the ${locked} path and leaves build holding it`,
		[lockPathsFrom(sources), acquiredInScope("build")],
		function* ({ cli, lock }) {
			yield* cli.runsInside("check", "build", cli.commands.reportsHolderId);

			yield* outcomes([
				["check's exit code", () => cli.exitCodeOf("check"), 0],
				["check's lock path", () => cli.lockPathGivenTo("check"), locked],
				["check's holder id", () => cli.holderIdGivenTo("check"), "build's holder id"],
				["lock holder after check exits", () => lock.holder(locked), "build"],
			]);
		},
		CLI_TIMEOUT_MS,
	);
}

lockStory.it(
	"a child of a joined hold receives build's HEAVY_PROCESS_LOCK path and holder id while build keeps the lock",
	[heldBy("build"), inheritsHolderIdOf("build"), lockPathsFrom(["HEAVY_PROCESS_LOCK", "HOME"]), acquiredInScope("joined")],
	function* ({ cli, lock }) {
		yield* cli.runsInside("check", "joined", cli.commands.reportsHolderId);

		yield* outcomes([
			["check's lock path", () => cli.lockPathGivenTo("check"), "HEAVY_PROCESS_LOCK"],
			["check's holder id", () => cli.holderIdGivenTo("check"), "build's holder id"],
			["lock holder after check exits", () => lock.holder(), "build"],
		]);
	},
	CLI_TIMEOUT_MS,
);
