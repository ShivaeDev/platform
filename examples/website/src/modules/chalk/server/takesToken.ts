import { Duration, Effect } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { BUCKET_DRIPS_PER_SECOND, BUCKET_HOLDS } from "#modules/chalk/bucket.ts";

export const takesToken = Effect.gen(function* () {
	const { id } = yield* SessionUser;
	return yield* rateLimit({ key: `saves:${id}`, per: BUCKET_HOLDS, window: Duration.seconds(BUCKET_HOLDS / BUCKET_DRIPS_PER_SECOND) });
});
