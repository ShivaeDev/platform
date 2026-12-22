import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NOTES_CLIENT } from "#test/generateVerbs.ts";
import { generatedOnce, notesApplication, project } from "#test/project.ts";

const GONE = "src/generated/modules/gone/gone.ts";
const GONE_SOURCE = "src/modules/gone/gone.ts";

project.it(
	"two generate runs that overlap, as an install and a dev server start them, both succeed wherever they meet, and leave what one run leaves",
	[notesApplication(), generatedOnce()],
	function* ({ anEarlierRunLeft, everythingUnder, generates, heldGenerateContinues, removes, startsGeneratingHeld, upToDate }) {
		yield* removes(NOTES_CLIENT);
		yield* startsGeneratingHeld("one that writes", { before: "renaming its draft over", file: NOTES_CLIENT });
		yield* outcomes([
			["a second run writes the same client", () => generates(), { files: { [NOTES_CLIENT]: "written" }, problems: [] }],
			["the first run", () => heldGenerateContinues("one that writes"), { problems: [] }],
		]);

		yield* removes(NOTES_CLIENT);
		yield* startsGeneratingHeld("one that writes", { before: "renaming its draft over", file: NOTES_CLIENT });
		yield* startsGeneratingHeld("one that lists", { before: "listing the draft folder of", file: NOTES_CLIENT });
		yield* outcomes([
			["the first run renames its draft", () => heldGenerateContinues("one that writes"), { problems: [] }],
			["the second run finds the draft's folder gone", () => heldGenerateContinues("one that lists"), { problems: [] }],
		]);

		for (const before of ["reading", "removing"] as const) {
			yield* anEarlierRunLeft(GONE, GONE_SOURCE);
			yield* startsGeneratingHeld("one that cleans up", { before, file: GONE });
			yield* outcomes([
				[`a second run removes an old client before the first is ${before} it`, () => generates(), { files: { [GONE]: "removed" }, problems: [] }],
				["the first run finds it gone", () => heldGenerateContinues("one that cleans up"), { problems: [] }],
			]);
		}

		yield* outcomes([
			["src/generated", () => everythingUnder("src/generated"), ["modules", "modules/gone", "modules/notes", "modules/notes/notes.ts"]],
			["the cache", () => everythingUnder("node_modules/.cache/@shivaedev/build"), ["run.json"]],
			["generate --check", () => upToDate(), "every generated file is up to date"],
		]);
	},
);
