import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { planning } from "#ci/test-support/planning.ts";
import { recordedSeconds } from "#ci/test-support/recordedSeconds.ts";

const LAST_SECONDS = {
	"|fixture:dom| shared.test.ts": 15,
	"|fixture:heavy| heavy.test.ts": 5,
	"|fixture:unit| shared.test.ts": 26,
	"|fixture:unit| small.test.ts": 5,
};

planning.it(
	"two shards take equally long, and each starts with its slowest file and ends with the serial ones",
	[recordedSeconds(LAST_SECONDS)],
	function* ({ shard }) {
		yield* outcomes([
			["first shard", () => shard(1, 2), ["|fixture:unit| shared.test.ts", "|fixture:dom| shared.test.ts"]],
			["second shard", () => shard(2, 2), ["|fixture:unit| small.test.ts", "|fixture:unit| new.test.ts", "|fixture:heavy| heavy.test.ts"]],
		]);
	},
);

planning.it(
	"the files of a project stay on one shard while it has room, so that fewer workers load the project's modules",
	[
		recordedSeconds({
			"|fixture:dom| shared.test.ts": 10,
			"|fixture:heavy| heavy.test.ts": 2,
			"|fixture:unit| shared.test.ts": 10,
			"|fixture:unit| small.test.ts": 10,
		}),
	],
	function* ({ shard }) {
		yield* outcomes([
			["first shard", () => shard(1, 2), ["|fixture:dom| shared.test.ts", "|fixture:heavy| heavy.test.ts"]],
			["second shard", () => shard(2, 2), ["|fixture:unit| shared.test.ts", "|fixture:unit| small.test.ts", "|fixture:unit| new.test.ts"]],
		]);
	},
);

planning.it(
	"a shard runs the files of one project in a row, so that they share loaded modules",
	[recordedSeconds(LAST_SECONDS)],
	function* ({ shard }) {
		expect(yield* shard(1, 1)).toStrictEqual([
			"|fixture:unit| shared.test.ts",
			"|fixture:unit| small.test.ts",
			"|fixture:unit| new.test.ts",
			"|fixture:dom| shared.test.ts",
			"|fixture:heavy| heavy.test.ts",
		]);
	},
);

planning.it("every test file runs in exactly one shard, in whatever order each shard finds the files", [recordedSeconds({})], function* ({ shard }) {
	const shards = [...(yield* shard(1, 3)), ...(yield* shard(2, 3, "reversed")), ...(yield* shard(3, 3))];

	expect(shards.sort((left, right) => left.localeCompare(right))).toStrictEqual([
		"|fixture:dom| shared.test.ts",
		"|fixture:heavy| heavy.test.ts",
		"|fixture:unit| new.test.ts",
		"|fixture:unit| shared.test.ts",
		"|fixture:unit| small.test.ts",
	]);
});
