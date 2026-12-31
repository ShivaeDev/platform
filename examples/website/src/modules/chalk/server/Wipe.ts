import { DateTime, Option, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";

export const Wipe = command("wipe", {
	payload: { id: Schema.Int },
	*run({ id }) {
		const { id: wiperId, userId } = yield* ownCreature;
		yield* rateLimit({ key: `wipe:${userId}`, per: 30, window: "1 minute" });
		const rows = yield* NoteRows;
		if (Option.isSome(yield* rows.findOne({ where: { id, stage: "live" } }))) {
			yield* rows.update({ endedAt: yield* DateTime.now, id, stage: "wiped", wiperId }, { columns: ["endedAt", "stage", "wiperId"] });
		}
	},
});
