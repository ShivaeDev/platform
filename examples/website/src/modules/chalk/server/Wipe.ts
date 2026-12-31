import { DateTime, Effect, Option, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import { MOST_RUBS, Rub } from "#modules/chalk/shapes.ts";

const MOST_POINTS = 2000;

// A rub goes on at the end of the one with its key, like a line that somebody draws, and leaves the note itself as it is.
const rub = Effect.fn("Chalk.rub")(function* ({ gone, id, key, points, size }: typeof Rub.Type, wiperId: number) {
	const rows = yield* NoteRows;
	const note = yield* rows.findOne({ where: { id, stage: "live" } });
	if (Option.isNone(note)) {
		return;
	}
	const now = yield* DateTime.now;
	const before = note.value.rubs.find((each) => each.key === key);
	const others = note.value.rubs.filter((each) => each !== before).slice(1 - MOST_RUBS);
	const rubs =
		points.length === 0 ? note.value.rubs : [...others, { key, points: [...(before?.points ?? []), ...points].slice(0, MOST_POINTS), size }];
	const rest = gone ? ({ endedAt: now, stage: "wiped" } as const) : ({ endedAt: null, stage: "live" } as const);
	yield* rows.update({ id, rubs, wipedAt: now, wiperId, ...rest }, { columns: ["endedAt", "rubs", "stage", "wipedAt", "wiperId"] });
}, transact());

export const Wipe = command("wipe", {
	payload: { rubs: Schema.Array(Rub).check(Schema.isMaxLength(200)) },
	*run({ rubs }) {
		const { id: wiperId, userId } = yield* ownCreature;
		yield* rateLimit({ key: `wipe:${userId}`, per: 400, window: "1 minute" });
		yield* Effect.forEach(rubs, (each) => rub(each, wiperId), { discard: true });
	},
});
