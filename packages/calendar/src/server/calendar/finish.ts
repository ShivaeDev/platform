import { Effect, Option } from "effect";
import type { CalendarAnswer } from "#CalendarAnswer.ts";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { CalendarSignIns } from "#server/CalendarSignIns.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export type ConnectResult = "connected" | "declined" | "expired";

export const finish = Effect.fn("Calendar.finish")(function* (owner: string, { code, state }: CalendarAnswer) {
	if (!(yield* (yield* CalendarSignIns).take(owner, state))) {
		return "expired" satisfies ConnectResult;
	}
	if (code === undefined) {
		return "declined" satisfies ConnectResult;
	}
	const connections = yield* CalendarConnections;
	const earlier = Option.getOrUndefined(yield* connections.find(owner));
	const grant = yield* (yield* GoogleCalendar).connect(code, earlier?.calendarId);
	if (Option.isNone(grant)) {
		return "declined" satisfies ConnectResult;
	}
	yield* connections.save(owner, grant.value);
	return "connected" satisfies ConnectResult;
});
