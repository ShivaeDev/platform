import { Effect } from "effect";
import { beginSignIn } from "#server/calendar/beginSignIn.ts";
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
		const state = yield* beginSignIn(owner, page.href);
		return yield* (yield* GoogleCalendar).authorizeUrl(state);
	});
}
