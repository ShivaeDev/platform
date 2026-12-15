import type { BundleInfo } from "@capgo/capacitor-updater";
import { Effect, Schema } from "effect";
import { leaveLaunchToThisPage } from "#client/adapters/openLinks.ts";
import { remembered } from "#client/parts/adapters/pageMemory.ts";
import { originOf, routeOn, type ShownRoute } from "#client/parts/routeOn.ts";

const Shown = Schema.Struct({ origin: Schema.String, route: Schema.String });

export const leftRoute = remembered("left-route", Schema.fromJsonString(Shown));

const routeAfterUpdate = remembered(
	"route-after-update",
	Schema.fromJsonString(Schema.Struct({ archive: Schema.String, atStart: Schema.Boolean, shown: Schema.optionalKey(Shown) })),
);

function shownRoute(): ShownRoute {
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

export function restartsInto({ checksum }: BundleInfo) {
	return routeAfterUpdate.write({ archive: checksum, atStart: false, shown: shownRoute() });
}

export function startsInto({ checksum }: BundleInfo, left: ShownRoute | undefined) {
	return routeAfterUpdate.write({ archive: checksum, atStart: true, ...(left === undefined ? {} : { shown: left }) });
}

// Only the update that was started reopens the route, found by the checksum of its archive, and only once. The page that started it with
// the app may have marked the link that launched the app as handled before it ended, so the new page opens that link after the route.
export const reopenRoute = Effect.fnUntraced(function* (running: string) {
	const saved = yield* routeAfterUpdate.take;
	if (saved?.archive !== running) {
		return;
	}
	const route = saved.shown === undefined ? undefined : routeOn(originOf(window.location), saved.shown);
	if (route !== undefined) {
		window.history.replaceState(null, "", route);
	}
	if (saved.atStart) {
		yield* leaveLaunchToThisPage;
	}
});
