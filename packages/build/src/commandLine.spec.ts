import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { generator, notesProject } from "#test/generator.ts";

const NOTES = "src/generated/modules/notes/notes.ts";

generator.it(
	"shivaedev-build generate starts the compiler for a project it has not generated and closes it again, and starts none while nothing changed",
	[notesProject()],
	function* ({ generatedFile, removesTheGeneratedFile, runsFromSource }) {
		yield* outcomes([
			[
				"generate --check in a fresh checkout",
				() => runsFromSource("generate", "--check"),
				{ code: 1, compilers: 1, printed: [`${NOTES}: missing`], problems: [`${NOTES} is missing; run \`pnpm generate\``] },
			],
			["the file after --check", () => generatedFile(NOTES), "missing"],
			["generate", () => runsFromSource("generate"), { code: 0, compilers: 1, printed: [`${NOTES}: written`], problems: [""] }],
			[
				"generate again",
				() => runsFromSource("generate"),
				{ code: 0, compilers: 0, printed: [`${NOTES}: unchanged, from the cache`], problems: [""] },
			],
		]);
		const written = yield* generatedFile(NOTES);
		yield* removesTheGeneratedFile(NOTES);

		yield* outcomes([
			[
				"generate after the file was removed",
				() => runsFromSource("generate"),
				{ code: 0, compilers: 0, printed: [`${NOTES}: written`], problems: [""] },
			],
			["the file that came back", () => generatedFile(NOTES), written],
		]);
	},
);
