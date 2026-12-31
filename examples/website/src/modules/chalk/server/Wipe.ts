import { DateTime, Effect, Option, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { isWipedAway } from "#modules/chalk/marks.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import { Rub } from "#modules/chalk/shapes.ts";

const rub = Effect.fn("Chalk.rub")(function* ({ gone: rubbed, id }: typeof Rub.Type, wiperId: number) {
	const rows = yield* NoteRows;
	const note = yield* rows.findOne({ where: { id, stage: "live" } });
	if (Option.isNone(note)) {
		return;
	}
	const now = yield* DateTime.now;
	const { strokes, text } = note.value;
	const { length } = strokes === null ? (text ?? "") : strokes.flat();
	const gone = [...new Set([...note.value.gone, ...rubbed.filter((index) => index >= 0 && index < length)])];
	const rest = isWipedAway({ gone, strokes, text }) ? ({ endedAt: now, stage: "wiped" } as const) : ({ endedAt: null, stage: "live" } as const);
	yield* rows.update({ gone, id, wipedAt: now, wiperId, ...rest }, { columns: ["endedAt", "gone", "stage", "wipedAt", "wiperId"] });
}, transact());

export const Wipe = command("wipe", {
	payload: { rubs: Schema.Array(Rub).check(Schema.isMaxLength(200)) },
	*run({ rubs }) {
		const { id: wiperId, userId } = yield* ownCreature;
		yield* rateLimit({ key: `wipe:${userId}`, per: 400, window: "1 minute" });
		yield* Effect.forEach(rubs, (each) => rub(each, wiperId), { discard: true });
	},
});
