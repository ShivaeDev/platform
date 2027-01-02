import { Array as Arr, DateTime, Effect, Order } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { correctStartTime } from "#modules/chalk/server/correctStartTime.ts";
import { countAgainstRateLimit } from "#modules/chalk/server/countAgainstRateLimit.ts";
import { findOwnCreature } from "#modules/chalk/server/findOwnCreature.ts";
import { NoteRepository, WiperPathRepository } from "#modules/chalk/server/repositories.ts";
import { WipeUpdate } from "#modules/chalk/shapes.ts";

const saveWipe = Effect.fn("Chalk.saveWipe")(function* ({ wipedNoteIds, wiperPaths }: typeof WipeUpdate.Type, creatureId: number) {
	const notes = yield* NoteRepository;
	const savedPaths = yield* WiperPathRepository;
	const savedAt = yield* DateTime.now;
	yield* savedPaths.upsertMany(
		wiperPaths.map((path) => ({ ...path, beganAt: correctStartTime(path.beganAt, savedAt), creatureId, savedAt })),
		{ updateColumns: ["points", "savedAt"] },
	);
	// Every visitor may wipe away the chalk of every other one, so the notes of anyone are found here.
	const wipedNotes = yield* notes.findMany({
		orderBy: { direction: "asc", field: "id" },
		where: { id: { in: wipedNoteIds }, stage: "live", userId: anyone },
	});
	yield* Effect.forEach(wipedNotes, ({ id, userId }) =>
		notes.updateVoid({ endedAt: savedAt, id, stage: "wiped", userId }, { columns: ["endedAt", "stage"] }),
	);
}, transact());

// Saves where a visitor went over the chalk with one of three tools, the wiper, a wet finger or water drops. All three leave wiper paths. A path that
// grows is sent again with all its points and replaces the saved one. It belongs to the creature, the little figure that stands for the visitor on
// the page. A note is a text or a drawn line, and the browser says which ones are wiped away, because only it knows where the letters of a text are
// on the page.
export const Wipe = command("wipe", {
	payload: WipeUpdate,
	*run(wipe) {
		if (wipe.wiperPaths.length > 0) {
			yield* Effect.annotateCurrentSpan({ "chalk.tools": Arr.sort([...new Set(wipe.wiperPaths.map(({ tool }) => tool))], Order.String).join(" ") });
		}
		const { id: creatureId } = yield* findOwnCreature;
		const { savesLeft } = yield* countAgainstRateLimit;
		yield* saveWipe(wipe, creatureId);
		return { savesLeft };
	},
});
