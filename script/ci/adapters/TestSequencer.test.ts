import { expect } from "vitest";
import { planning } from "#ci/test-support/planning.ts";
import { testFiles } from "#ci/test-support/testFiles.ts";

const LAST_SECONDS = {
	"|fixture:dom| shared.test.ts": 15,
	"|fixture:heavy| heavy.test.ts": 5,
	"|fixture:unit| shared.test.ts": 26,
	"|fixture:unit| small.test.ts": 5,
};

planning.it(
	"two shards take equally long, and each starts with its slowest file and ends with the serial ones",
	[testFiles(LAST_SECONDS)],
	function* ({ shard }) {
		expect(yield* shard(1, 2)).toStrictEqual(["|fixture:unit| small.test.ts", "|fixture:unit| new.test.ts", "|fixture:heavy| heavy.test.ts"]);
		expect(yield* shard(2, 2)).toStrictEqual(["|fixture:unit| shared.test.ts", "|fixture:dom| shared.test.ts"]);
	},
);

planning.it("every test file runs in exactly one shard, in whatever order each shard finds the files", [testFiles({})], function* ({ shard }) {
	const shards = [...(yield* shard(1, 3)), ...(yield* shard(2, 3, "reversed")), ...(yield* shard(3, 3))];

	expect(shards.sort((left, right) => left.localeCompare(right))).toStrictEqual([
		"|fixture:dom| shared.test.ts",
		"|fixture:heavy| heavy.test.ts",
		"|fixture:unit| new.test.ts",
		"|fixture:unit| shared.test.ts",
		"|fixture:unit| small.test.ts",
	]);
});
