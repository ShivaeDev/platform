import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";
import { markedLines } from "#test/markedLines.ts";
import { secondErrors } from "#test/secondErrors.ts";
import { assertThat } from "#testing/assertThat.ts";

biomeStory.it(
	"Quality's preset refuses a second error for exactly the tags that @shivaedev/errors exports",
	[presetInstalled(), repositoryHas(secondErrors)],
	function* ({ checks, reported }) {
		yield* checks();

		yield* assertThat(yield* reported("plugin"), (actual) => actual.toEqual(markedLines(secondErrors)));
	},
);
