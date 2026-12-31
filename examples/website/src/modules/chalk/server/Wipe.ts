import { DateTime, Effect, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { begunAt } from "#modules/chalk/server/begunAt.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows, RubRows } from "#modules/chalk/server/repositories.ts";
import { takesToken } from "#modules/chalk/server/takesToken.ts";
import { Rub } from "#modules/chalk/shapes.ts";

const ends = Effect.fn("Chalk.ends")(function* (gone: readonly number[], now: DateTime.Utc) {
	const rows = yield* NoteRows;
	const notes = yield* rows.findMany({ orderBy: { direction: "asc", field: "id" }, where: { id: { in: gone }, stage: "live", userId: anyone } });
	yield* Effect.forEach(notes, ({ id, userId }) => rows.updateVoid({ endedAt: now, id, stage: "wiped", userId }, { columns: ["endedAt", "stage"] }), {
		discard: true,
	});
});

const rub = Effect.fn("Chalk.rub")(function* (gone: readonly number[], rubs: readonly (typeof Rub.Type)[], creatureId: number) {
	const now = yield* DateTime.now;
	if (rubs.length > 0) {
		yield* (yield* RubRows).upsertMany(
			rubs.map((each) => ({ ...each, beganAt: begunAt(each.beganAt, now), creatureId, rubbedAt: now })),
			{ updateColumns: ["points", "rubbedAt"] },
		);
	}
	if (gone.length > 0) {
		yield* ends(gone, now);
	}
}, transact());

// Each pass comes whole, so a save that is sent twice changes nothing. The page says which notes are gone, because only it knows where the letters are.
export const Wipe = command("wipe", {
	payload: { gone: Schema.Array(Schema.Int).check(Schema.isMaxLength(200)), rubs: Schema.Array(Rub).check(Schema.isMaxLength(40)) },
	*run({ gone, rubs }) {
		const { id } = yield* ownCreature;
		const taken = yield* takesToken;
		yield* rub(gone, rubs, id);
		return taken;
	},
});
