import { Duration, Effect } from "effect";
import { TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { BUCKET_TOKENS, SAVES_PER_TOKEN, SAVES_REFILLED_PER_SECOND } from "#modules/chalk/tokenBucket.ts";

const SAVES_IN_FULL_BUCKET = BUCKET_TOKENS * SAVES_PER_TOKEN;
const SECONDS_TO_REFILL_BUCKET = SAVES_IN_FULL_BUCKET / SAVES_REFILLED_PER_SECOND;

// The rate limit of a visitor, which everything they save counts against: a piece of a line, a text, a flower or a wipe.
export const spendSave = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	const { left: savesLeft } = yield* rateLimit({
		key: `saves:${userId}`,
		per: SAVES_IN_FULL_BUCKET,
		window: Duration.seconds(SECONDS_TO_REFILL_BUCKET),
	}).pipe(
		Effect.catchTag("TooManyRequests", () => Effect.fail(new TooManyRequests({ message: "Your bucket is empty. Wait a moment and try again." }))),
	);
	return { savesLeft };
});
