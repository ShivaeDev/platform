import { Duration, Effect } from "effect";
import { TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { BUCKET_SLICES_PER_TOKEN, BUCKET_SLICES_REFILLED_PER_SECOND, BUCKET_TOKENS } from "#modules/chalk/bucket.ts";

const SLICES_IN_FULL_BUCKET = BUCKET_TOKENS * BUCKET_SLICES_PER_TOKEN;
const SECONDS_TO_REFILL_BUCKET = SLICES_IN_FULL_BUCKET / BUCKET_SLICES_REFILLED_PER_SECOND;

// The rate limit of a visitor. They have a bucket of tokens that refills slowly, and everything they save costs one slice of a token.
export const spendSlice = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	const { left: slicesLeft } = yield* rateLimit({
		key: `saves:${userId}`,
		per: SLICES_IN_FULL_BUCKET,
		window: Duration.seconds(SECONDS_TO_REFILL_BUCKET),
	}).pipe(
		Effect.catchTag("TooManyRequests", () => Effect.fail(new TooManyRequests({ message: "Your bucket is empty. Wait a moment and try again." }))),
	);
	return { slicesLeft };
});
