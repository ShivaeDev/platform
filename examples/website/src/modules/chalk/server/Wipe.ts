import { DateTime, Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { findOwnCreature } from "#modules/chalk/server/findOwnCreature.ts";
import { plausibleStart } from "#modules/chalk/server/plausibleStart.ts";
import { NoteRepository, WiperPathRepository } from "#modules/chalk/server/repositories.ts";
import { spendSlice } from "#modules/chalk/server/spendSlice.ts";
import { WipeUpdate } from "#modules/chalk/shapes.ts";

// Every visitor may wipe away the chalk of every other one, so the notes of anyone are found here.
const endWipedNotes = Effect.fn("Chalk.endWipedNotes")(function* (wipedNoteIds: readonly number[], endedAt: DateTime.Utc) {
	const notes = yield* NoteRepository;
	const wipedNotes = yield* notes.findMany({
		orderBy: { direction: "asc", field: "id" },
		where: { id: { in: wipedNoteIds }, stage: "live", userId: anyone },
	});
	yield* Effect.forEach(
		wipedNotes,
		({ id, userId }) => notes.updateVoid({ endedAt, id, stage: "wiped", userId }, { columns: ["endedAt", "stage"] }),
		{ discard: true },
	);
});

const saveWipe = Effect.fn("Chalk.saveWipe")(function* ({ wipedNoteIds, wiperPaths }: typeof WipeUpdate.Type, creatureId: number) {
	const savedPaths = yield* WiperPathRepository;
	const savedAt = yield* DateTime.now;
	if (wiperPaths.length > 0) {
		yield* savedPaths.upsertMany(
			wiperPaths.map((path) => ({ ...path, beganAt: plausibleStart(path.beganAt, savedAt), creatureId, savedAt })),
			{ updateColumns: ["points", "savedAt"] },
		);
	}
	if (wipedNoteIds.length > 0) {
		yield* endWipedNotes(wipedNoteIds, savedAt);
	}
}, transact());

// Saves where the wiper, a wet finger or water drops went over the chalk. A path that grows is sent again with all its points and replaces
// the saved one. The browser says which notes are wiped away, because only it knows where the letters of a text are on the page.
export const Wipe = command("wipe", {
	payload: WipeUpdate,
	*run(wipe) {
		const { id: creatureId } = yield* findOwnCreature;
		const { slicesLeft } = yield* spendSlice;
		yield* saveWipe(wipe, creatureId);
		return { slicesLeft };
	},
});
