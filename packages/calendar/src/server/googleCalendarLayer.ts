import { Config, Effect, Layer, Option } from "effect";
import { CalendarUnavailable } from "#server/failures.ts";
import { type CalendarGrant, GoogleCalendar } from "#server/GoogleCalendar.ts";
import { googleCalendars } from "#server/googleCalendars.ts";
import { googleTokens } from "#server/googleTokens.ts";

const overHttp = Effect.fnUntraced(function* (clientId: string, calendarName: string) {
	const tokens = yield* googleTokens(clientId);
	const calendars = yield* googleCalendars;
	return GoogleCalendar.of({
		authorizeUrl: (state) => Effect.succeed(tokens.authorizeUrl(state)),
		busy: Effect.fn("GoogleCalendar.busy")(function* (refreshToken, range) {
			return yield* calendars.busy(yield* tokens.renew(refreshToken), range);
		}),
		connect: Effect.fn("GoogleCalendar.connect")(function* (code, earlierCalendarId) {
			const granted = yield* tokens.exchange(code);
			if (Option.isNone(granted)) {
				return Option.none<CalendarGrant>();
			}
			const { accessToken, refreshToken } = granted.value;
			const earlier = earlierCalendarId === undefined ? Option.none<string>() : yield* calendars.find(accessToken, earlierCalendarId);
			const calendarId = Option.isSome(earlier) ? earlier.value : yield* calendars.make(accessToken, calendarName);
			return Option.some({ calendarId, refreshToken });
		}),
		offered: true,
		put: Effect.fn("GoogleCalendar.put")(function* ({ calendarId, refreshToken }, event) {
			// Every job asks for a new access token. That is one more request, and it is how a withdrawn access shows at once.
			const accessToken = yield* tokens.renew(refreshToken);
			if ((yield* calendars.put(accessToken, calendarId, event)) === "put") {
				return calendarId;
			}
			const made = yield* calendars.make(accessToken, calendarName);
			yield* calendars.put(accessToken, made, event);
			return made;
		}),
		remove: Effect.fn("GoogleCalendar.remove")(function* ({ calendarId, refreshToken }, eventId) {
			yield* calendars.remove(yield* tokens.renew(refreshToken), calendarId, eventId);
		}),
		revoke: Effect.fn("GoogleCalendar.revoke")(tokens.revoke),
	});
});

function notSetUp() {
	const refused = Effect.fail(new CalendarUnavailable({ reason: "GOOGLE_CALENDAR_CLIENT_ID is not set" }));
	return GoogleCalendar.of({
		authorizeUrl: () => refused,
		busy: () => refused,
		connect: () => refused,
		offered: false,
		put: () => refused,
		remove: () => refused,
		revoke: () => refused,
	});
}

export function googleCalendarLayer({ calendarName }: { readonly calendarName: string }) {
	return Layer.effect(
		GoogleCalendar,
		Effect.gen(function* () {
			const clientId = yield* Config.option(Config.String("GOOGLE_CALENDAR_CLIENT_ID"));
			return Option.isNone(clientId) ? notSetUp() : yield* overHttp(clientId.value, calendarName);
		}),
	);
}
