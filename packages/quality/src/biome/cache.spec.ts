import { biomeCacheStory, untypedFiles } from "#test/biomeCacheStory.ts";
import { assertThat } from "#testing/assertThat.ts";

biomeCacheStory.it(
	"two parallel Quality runs with different Biome exceptions both pass on a cold cache",
	[untypedFiles],
	function* ({ results, runsInParallel }) {
		yield* runsInParallel();

		yield* assertThat(
			(yield* results()).map((run) => run.code),
			(actual) => actual.toEqual([0, 0]),
		);
	},
);
