import { Duration, Effect } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { SAVES_IN_FULL_BUCKET, SAVES_REFILLED_PER_SECOND } from "#modules/chalk/saves.ts";

// Keeps one visitor from filling the whole page. Everything they save takes one from their allowance: a piece of a line, a text, a flower or a wipe.
// With none left this fails and nothing is saved. The allowance grows back steadily.
export const spendSave = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	const timeToRefill = Duration.seconds(SAVES_IN_FULL_BUCKET / SAVES_REFILLED_PER_SECOND);
	const { left: savesLeft } = yield* rateLimit({
		key: `saves:${userId}`,
		per: SAVES_IN_FULL_BUCKET,
		window: timeToRefill,
	});
	return { savesLeft };
});
