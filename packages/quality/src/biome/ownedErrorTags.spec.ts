import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { listedTags, ownedTags } from "#test/ownedErrorTags.ts";
import { assertThat } from "#testing/assertThat.ts";

const TAGS = [...new Set([...listedTags(), ...ownedTags])];

biomeStory.it(
	"Quality's preset refuses a second error for exactly the tags that @shivaedev/errors exports",
	[
		presetInstalled(),
		repositoryHas(...TAGS.map((tag) => ({ content: `export const error = Schema.TaggedError<${tag}>()("${tag}", {});\n`, path: `src/${tag}.ts` }))),
	],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported("plugin"), (actual) => actual.toEqual(ownedTags.map((tag) => `src/${tag}.ts:1`)));
	},
);
