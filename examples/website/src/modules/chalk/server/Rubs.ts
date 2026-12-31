import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/server/janitor.ts";
import { serverNow } from "#modules/chalk/server/now.ts";
import { rubsSince } from "#modules/chalk/server/rubsSince.ts";

// Where the wiper went. Older rubs lie over nothing, because the janitor has swept all chalk of that time.
export const Rubs = query("rubs", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const rubs = yield* rubsSince(DateTime.subtract(yield* DateTime.now, { seconds: JANITOR_COMES_AFTER_SECONDS + 60 }));
		return { rubs, ...(yield* serverNow) };
	},
});
