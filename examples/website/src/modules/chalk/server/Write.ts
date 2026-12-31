import { DateTime, Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { Check } from "#modules/chalk/server/jobs.ts";
import { putUp } from "#modules/chalk/server/putUp.ts";
import { Written } from "#modules/chalk/shapes.ts";

// The note and the job that checks it are saved together, or neither is.
const save = Effect.fn("Chalk.save")(function* ({ text, ...spot }: typeof Written.Type, createdAt: DateTime.Utc) {
	const { id } = yield* putUp(spot, { createdAt, liveAt: null, stage: "waiting", strokes: null, text });
	yield* Check.enqueue({ id });
	return { id, text };
}, transact());

export const Write = command("write", {
	payload: Written,
	*run(written) {
		const now = yield* DateTime.now;
		const { id: userId } = yield* SessionUser;
		yield* rateLimit({ key: `chalk:${userId}`, per: 20, window: "1 minute" });
		return yield* save(written, now);
	},
});
