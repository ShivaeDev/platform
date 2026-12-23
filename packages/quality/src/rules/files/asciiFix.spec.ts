import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { assertThat } from "#testing/assertThat.ts";

const REPLACEMENTS = config(
	'{ sources: ["."], rules: { "files/ascii": { options: { files: ["text.txt"], forbidden: [{ codePoint: 0x20_1c, replacement: \'"\' }, { codePoint: 0x20_1d, replacement: \'"\' }, { codePoint: 0x20_26, replacement: "..." }, { range: [0x20_0b, 0x20_0b], replacement: "" }, { range: [0xfe_ff, 0xfe_ff], replacement: "" }, { codePoint: 0x20_14, message: "Reword this without an em dash." }] } } } }',
);

repositoryStory.it(
	"quality fix writes the configured replacement of a character and leaves one that a person has to reword",
	[
		qualityInstalled(),
		repositoryHas(REPLACEMENTS, { content: "\uFEFF\u201Chello\u201D \u2026 hidden\u200B keep \u2192 Caf\u00e9 \u2014\n", path: "text.txt" }),
	],
	function* ({ reads, runs }) {
		yield* runs("fix");

		yield* assertThat(yield* reads("text.txt"), (actual) => actual.toBe('"hello" ... hidden keep \u2192 Caf\u00e9 \u2014\n'));
	},
	CLI_TIMEOUT,
);
