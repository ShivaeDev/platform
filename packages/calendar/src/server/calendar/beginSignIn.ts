import { Clock, Duration, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { CalendarSignIns } from "#server/CalendarSignIns.ts";

const LIFETIME = Duration.minutes(10);
const STATE_BYTES = 32;

export const beginSignIn = Effect.fn("Calendar.beginSignIn")(function* (owner: string, returnTo: string) {
	const signIns = yield* CalendarSignIns;
	const now = yield* Clock.currentTimeMillis;
	const state = Base64Url.encode(yield* (yield* SecureRandom.SecureRandom).randomBytes(STATE_BYTES));
	yield* signIns.delete({ expiresAt: { lte: new Date(now) }, owner: anyone });
	yield* signIns.insertVoid({ expiresAt: new Date(now + Duration.toMillis(LIFETIME)), owner, returnTo, state });
	return state;
});
