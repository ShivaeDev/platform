import { Effect } from "effect";
import { CalendarSignIns } from "#server/CalendarSignIns.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

// Google's answer goes to this address, so another website must never be one.
function isOwnPage({ origin, protocol }: URL, appOrigin: string) {
	return origin === appOrigin || (protocol !== "http:" && protocol !== "https:");
}

export function connect(appOrigin: string) {
	return Effect.fn("Calendar.connect")(function* (owner: string, returnTo: string) {
		const page = new URL(returnTo, appOrigin);
		if (!isOwnPage(page, appOrigin)) {
			return yield* Effect.die(new Error("A calendar connection returns to a path of the app or to the scheme of its phone app"));
		}
		const state = yield* (yield* CalendarSignIns).begin(owner, page.href);
		return yield* (yield* GoogleCalendar).authorizeUrl(state);
	});
}
