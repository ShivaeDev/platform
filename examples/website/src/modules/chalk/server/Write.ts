import { DateTime, Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { Check } from "#modules/chalk/server/jobs.ts";
import { putUp } from "#modules/chalk/server/putUp.ts";
import { takesToken } from "#modules/chalk/server/takesToken.ts";
import { Written } from "#modules/chalk/shapes.ts";

// The note and the job that checks it are saved together, or neither is.
const save = Effect.fn("Chalk.save")(function* ({ text, ...spot }: typeof Written.Type, createdAt: DateTime.Utc) {
	const { id } = yield* putUp({ ...spot, strength: 2, tool: "chalk" }, { createdAt, liveAt: null, stage: "waiting", strokes: null, text });
	yield* Check.enqueue({ id });
	return { id, text };
}, transact());

export const Write = command("write", {
	payload: Written,
	*run(written) {
		const now = yield* DateTime.now;
		const { left } = yield* takesToken;
		return { ...(yield* save(written, now)), left };
	},
});
