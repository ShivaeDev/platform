import { Schema } from "effect";
import { remembered } from "#client/parts/adapters/pageMemory.ts";
import { originOf, type ShownRoute } from "#client/parts/routeOn.ts";

const Shown = Schema.Struct({ origin: Schema.String, route: Schema.String });

export const leftRoute = remembered("left-route", Schema.fromJsonString(Shown));

export const routeAfterUpdate = remembered(
	"route-after-update",
	Schema.fromJsonString(
		Schema.Struct({
			archive: Schema.String,
			atStart: Schema.Boolean,
			before: Schema.optionalKey(Schema.Array(Schema.String)),
			shown: Schema.optionalKey(Shown),
		}),
	),
);

export function shownRoute(): ShownRoute {
	const { hash, pathname, search } = window.location;
	return { origin: originOf(window.location), route: `${pathname}${search}${hash}` };
}

// The phone loads an update at the start of its page, so the person would lose their place. The update reopens the route on screen when
// the person restarts into it, and the one the app was left on when it starts with the app. An iPhone runs the page's handler of the app's
// pause only once the app is back in front, but tells the page that its visibility changes before it suspends it. The last change before
// the phone ends the app in the background is the one that hid it.
export function rememberLeftRoute(): void {
	leftRoute.writeNow(shownRoute());
}
