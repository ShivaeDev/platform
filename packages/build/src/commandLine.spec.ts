import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NOTES_CLIENT } from "#test/generateVerbs.ts";
import { notesApplication, project } from "#test/project.ts";

project.it(
	"shivaedev-build generate --check fails CI in a fresh checkout and names the missing client, and shivaedev-build generate writes it",
	[notesApplication()],
	function* ({ runsFromSource }) {
		yield* outcomes([
			[
				"generate --check",
				() => runsFromSource("generate", "--check"),
				{ code: 1, compilers: 1, printed: [`${NOTES_CLIENT}: missing`], problems: [`${NOTES_CLIENT} is missing; run \`pnpm generate\``] },
			],
			["generate", () => runsFromSource("generate"), { code: 0, compilers: 1, printed: [`${NOTES_CLIENT}: written`], problems: [""] }],
		]);
	},
);
