import { Clock, Duration, Effect, Option, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

const LIFETIME = Duration.minutes(10);
const STATE_BYTES = 32;

class CalendarSignIn extends Model.Class<CalendarSignIn>("CalendarSignIn")({
	expiresAt: Schema.Date,
	owner: owner(Schema.String),
	returnTo: Schema.String,
	state: Schema.String,
}) {}

const initialize = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const random = yield* SecureRandom.SecureRandom;
	const rows = yield* makeRepository(CalendarSignIn, { idColumn: "state", tableName: "calendar_sign_ins" });
	const begin = Effect.fn("CalendarSignIns.begin")(function* (person: string, returnTo: string) {
		const now = yield* Clock.currentTimeMillis;
		const state = Base64Url.encode(yield* random.randomBytes(STATE_BYTES));
		yield* rows.delete({ expiresAt: { lte: new Date(now) }, owner: anyone });
		yield* rows.insertVoid({ expiresAt: new Date(now + Duration.toMillis(LIFETIME)), owner: person, returnTo, state });
		return state;
	});
	const returnAddress = Effect.fn("CalendarSignIns.returnAddress")(function* (state: string) {
		return Option.map(yield* rows.findOne({ select: ["returnTo"], where: { owner: anyone, state } }), ({ returnTo }) => returnTo);
	});
	// Only the person who began it can finish it. Otherwise somebody could send their own link to another person, whose calendar would
	// then be connected to the sender's account.
	const take = Effect.fn("CalendarSignIns.take")(function* (person: string, state: string) {
		const now = new Date(yield* Clock.currentTimeMillis);
		const taken = yield* sql`delete from calendar_sign_ins where state = ${state} and owner = ${person} and expires_at > ${now} returning state`;
		return taken.length > 0;
	});
	return { begin, returnAddress, take };
});

export const CalendarSignIns = defineRepository({ id: "@shivaedev/calendar/CalendarSignIns", initialize });
