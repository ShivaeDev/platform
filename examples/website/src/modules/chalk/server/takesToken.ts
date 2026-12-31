import { Duration, Effect } from "effect";
import { TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { BUCKET_SLICES, BUCKET_SLICES_PER_SECOND, BUCKET_TOKENS } from "#modules/chalk/bucket.ts";

const SAVES = BUCKET_TOKENS * BUCKET_SLICES;

export const takesToken = Effect.gen(function* () {
	const { id } = yield* SessionUser;
	return yield* rateLimit({ key: `saves:${id}`, per: SAVES, window: Duration.seconds(SAVES / BUCKET_SLICES_PER_SECOND) }).pipe(
		Effect.catchTag("TooManyRequests", () => Effect.fail(new TooManyRequests({ message: "Your bucket is empty. Wait a moment and try again." }))),
	);
});
