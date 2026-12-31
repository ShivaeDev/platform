import { DateTime, Effect, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import { takesToken } from "#modules/chalk/server/takesToken.ts";
import { MOST_RUBS, Rub, type Rubs } from "#modules/chalk/shapes.ts";

const MOST_POINTS = 2000;

type Rubbed = typeof Rubs.Type;

// A rub goes on at the end of the one with its key, like a line that somebody draws, and leaves the note itself as it is.
function withRub(rubs: Rubbed, { key, points, size }: typeof Rub.Type): Rubbed {
	const before = rubs.find((each) => each.key === key);
	const others = rubs.filter((each) => each !== before).slice(1 - MOST_RUBS);
	return points.length === 0 ? rubs : [...others, { key, points: [...(before?.points ?? []), ...points].slice(0, MOST_POINTS), size }];
}

// One transaction for a whole save, because every window reads the page again after each commit.
const rub = Effect.fn("Chalk.rub")(function* (rubs: readonly (typeof Rub.Type)[], wiperId: number) {
	const rows = yield* NoteRows;
	const now = yield* DateTime.now;
	const ids = [...new Set(rubs.map(({ id }) => id))];
	const notes = yield* rows.findMany({ orderBy: { direction: "asc", field: "id" }, where: { id: { in: ids }, stage: "live" } });
	yield* Effect.forEach(
		notes,
		(note) => {
			const own = rubs.filter(({ id }) => id === note.id);
			const rest = own.some(({ gone }) => gone) ? ({ endedAt: now, stage: "wiped" } as const) : ({ endedAt: null, stage: "live" } as const);
			return rows.updateVoid(
				{ id: note.id, rubs: own.reduce(withRub, note.rubs), wipedAt: now, wiperId, ...rest },
				{ columns: ["endedAt", "rubs", "stage", "wipedAt", "wiperId"] },
			);
		},
		{ discard: true },
	);
}, transact());

export const Wipe = command("wipe", {
	payload: { rubs: Schema.Array(Rub).check(Schema.isMaxLength(200)) },
	*run({ rubs }) {
		const { id: wiperId } = yield* ownCreature;
		const taken = yield* takesToken;
		yield* rub(rubs, wiperId);
		return taken;
	},
});
