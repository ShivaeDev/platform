import { Effect, Option } from "effect";
import type { CalendarAnswer } from "#CalendarAnswer.ts";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { takeSignIn } from "#server/calendar/takeSignIn.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export type ConnectResult = "connected" | "declined" | "expired";

export const finish = Effect.fn("Calendar.finish")(function* (owner: string, { code, state }: CalendarAnswer) {
	if (!(yield* takeSignIn(owner, state))) {
		return "expired" satisfies ConnectResult;
	}
	if (code === undefined) {
		return "declined" satisfies ConnectResult;
	}
	const connections = yield* CalendarConnections;
	const earlier = Option.getOrUndefined(yield* connections.findOne({ where: { owner } }));
	const grant = yield* (yield* GoogleCalendar).connect(code, earlier?.calendarId);
	if (Option.isNone(grant)) {
		return "declined" satisfies ConnectResult;
	}
	const { calendarId, refreshToken } = grant.value;
	yield* connections.upsert(
		{ accessLostAt: null, calendarId, owner, refreshToken },
		{ updateColumns: ["accessLostAt", "calendarId", "refreshToken"] },
	);
	return "connected" satisfies ConnectResult;
});
