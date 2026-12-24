import { Clock, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { encrypted } from "@shivaedev/sql/encrypted.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import type { CalendarGrant } from "#server/GoogleCalendar.ts";

export class CalendarConnection extends Model.Class<CalendarConnection>("CalendarConnection")({
	accessLostAt: Schema.NullOr(Schema.Date),
	calendarId: Schema.String,
	owner: owner(Schema.String),
	refreshToken: encrypted(Schema.String),
}) {}

const initialize = Effect.gen(function* () {
	const rows = yield* makeRepository(CalendarConnection, {
		conflictColumns: ["owner"],
		idColumn: "owner",
		spanPrefix: "CalendarConnections",
		tableName: "calendar_connections",
	});
	const find = Effect.fn("CalendarConnections.find")(function* (connected: string) {
		return yield* rows.findOne({ where: { owner: connected } });
	});
	const forget = Effect.fn("CalendarConnections.forget")(function* (connected: string) {
		yield* rows.delete(connected);
	});
	const loseAccess = Effect.fn("CalendarConnections.loseAccess")(function* (connected: string) {
		yield* rows.updateVoid({ accessLostAt: new Date(yield* Clock.currentTimeMillis), owner: connected }, { columns: ["accessLostAt"] });
	});
	const moveTo = Effect.fn("CalendarConnections.moveTo")(function* (connected: string, calendarId: string) {
		yield* rows.updateVoid({ calendarId, owner: connected }, { columns: ["calendarId"] });
	});
	const save = Effect.fn("CalendarConnections.save")(function* (connected: string, { calendarId, refreshToken }: CalendarGrant) {
		yield* rows.upsert(
			{ accessLostAt: null, calendarId, owner: connected, refreshToken },
			{ updateColumns: ["accessLostAt", "calendarId", "refreshToken"] },
		);
	});
	return { find, forget, loseAccess, moveTo, save };
});

export const CalendarConnections = defineRepository({ id: "@shivaedev/calendar/CalendarConnections", initialize });
