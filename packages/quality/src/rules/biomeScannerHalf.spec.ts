import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const FLOATING_PROMISE = {
	content:
		"export async function load(): Promise<number> {\n\treturn await Promise.resolve(1);\n}\n\nexport function start(): void {\n\tload();\n}\n",
	path: "src/adapters/load.ts",
};

const AWAITED_PROMISE = {
	content:
		"export async function load(): Promise<number> {\n\treturn await Promise.resolve(1);\n}\n\nexport async function start(): Promise<void> {\n\tawait load();\n}\n",
	path: "src/adapters/load.ts",
};

const FLOATING_EXCEPTION = {
	content:
		'export default {\n\texceptions: [{ files: ["src/adapters/load.ts"], reason: "The loader starts in the background.", rules: ["biome/lint/nursery/noFloatingPromises"] }],\n};\n',
	path: "quality.config.ts",
};

repositoryStory.it(
	"the Biome rules that need its project scanner report only in a full lint, count as an entry's deep share and stale exceptions of theirs wait for a full lint",
	[qualityInstalled(), repositoryHas(FLOATING_PROMISE)],
	function* ({ reads, runs, writes }) {
		const fast = yield* runs("lint");
		const full = yield* runs("lint", "--full");
		yield* runs("baseline", "write");
		const baseline = yield* reads("quality-baseline.jsonl");
		const baselined = yield* runs("lint");
		yield* writes(FLOATING_EXCEPTION);
		yield* writes(AWAITED_PROMISE);
		yield* writes({ content: "", path: "quality-baseline.jsonl" });
		const stale = yield* runs("lint");
		const fullStale = yield* runs("lint", "--full");

		yield* withMatchers((expect) =>
			outcomes([
				["fast report", () => Effect.succeed(fast.stdout), expect.not.stringContaining("noFloatingPromises")],
				["fast closing line", () => Effect.succeed(fast.stdout), expect.stringContaining("biome scanner half")],
				[
					"full report",
					() => Effect.succeed(full.stdout),
					expect.stringContaining("error biome/lint/nursery/noFloatingPromises (1)\n  src/adapters/load.ts:6"),
				],
				[
					"baseline",
					() => Effect.succeed(baseline),
					expect.stringContaining('{"path":"src/adapters/load.ts","rule":"biome/lint/nursery/noFloatingPromises","count":1,"deep":1}\n'),
				],
				["fast lint of a baselined finding", () => Effect.succeed(baselined.outcome), "passed"],
				["fast lint of a stale exception", () => Effect.succeed(stale.outcome), "passed"],
				["full lint of a stale exception", () => Effect.succeed(fullStale.outcome), "rejected"],
				["its report", () => Effect.succeed(fullStale.stdout), expect.stringContaining("matches no finding")],
			]),
		);
	},
	CLI_TIMEOUT,
);
