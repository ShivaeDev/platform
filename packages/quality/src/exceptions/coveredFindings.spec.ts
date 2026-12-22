import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeFormatted, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { repositoryTracks } from "#test/repositoryTracks.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { withMatchers } from "#testing/assertThat.ts";

const REASON = "The external format requires it.";
const ANY = "biome/lint/suspicious/noExplicitAny";
const MEMBERS = "biome/assist/source/useSortedInterfaceMembers";

function parser(path: string, type: string) {
	return { content: `/** External format. */\nexport function parse(text: string): ${type} {\n\treturn JSON.parse(text);\n}\n`, path };
}

function remedy(pair: string): string {
	return `${pair} matches no finding. Remove this file/rule pair from exceptions in quality.config.ts.`;
}

repositoryStory.it(
	"one exception covers what Quality and Biome find in its files, until the author repairs a finding it names",
	[
		qualityInstalled(),
		repositoryHas(
			config(
				JSON.stringify({
					exceptions: [
						{ files: ["src/parse.ts", "src/ignored/parse.ts"], reason: REASON, rules: ["comments/no-jsdoc", ANY] },
						{ files: ["src/Pair.ts"], reason: REASON, rules: [MEMBERS] },
					],
					sources: ["src"],
				}),
			),
			{ content: "node_modules/\nsrc/ignored/\n", path: ".gitignore" },
			parser("src/parse.ts", "any"),
			parser("src/ignored/parse.ts", "any"),
			{ content: "export interface Pair {\n\tzebra: string;\n\talpha: string;\n}\n", path: "src/Pair.ts" },
		),
		biomeFormatted(),
		repositoryTracks("src/ignored/parse.ts"),
	],
	function* ({ outcome, reads, runs, stdout, writes }) {
		const biome = yield* reads("biome.json");
		yield* withMatchers((expect) =>
			outcomes([
				[
					"lint of covered findings",
					() => runs("lint"),
					expect.objectContaining({ outcome: "passed", stdout: expect.stringContaining("2 registered violations not shown") }),
				],
				["the repository's own Biome config", () => reads("biome.json"), biome],
			]),
		);

		yield* writes(
			{ content: parser("src/parse.ts", "unknown").content.replace("/** External format. */\n", ""), path: "src/parse.ts" },
			parser("src/ignored/parse.ts", "unknown"),
			{ content: "export interface Pair {\n\talpha: string;\n\tzebra: string;\n}\n", path: "src/Pair.ts" },
		);
		// The baseline takes on findings, so it must not take on an exception that has none.
		yield* runs("baseline", "write");
		yield* runs("lint");
		yield* withMatchers((expect) =>
			outcomes([
				["lint after the repair", () => outcome(), "rejected"],
				["repaired lint finding", () => stdout(), expect.stringContaining(remedy(`${ANY} src/parse.ts`))],
				["repaired finding in a tracked file Git ignores", () => stdout(), expect.stringContaining(remedy(`${ANY} src/ignored/parse.ts`))],
				["repaired assist finding", () => stdout(), expect.stringContaining(remedy(`${MEMBERS} src/Pair.ts`))],
				["repaired Quality finding", () => stdout(), expect.stringContaining("comments/no-jsdoc src/parse.ts matches no violation")],
				["finding that is still there", () => stdout(), expect.not.stringContaining("comments/no-jsdoc src/ignored/parse.ts")],
			]),
		);
	},
	CLI_TIMEOUT,
);
