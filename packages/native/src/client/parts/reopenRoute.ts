import { Effect } from "effect";
import { leaveLaunchToThisPage } from "#client/adapters/launchMark.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { routeAfterUpdate } from "#client/parts/routeAfterUpdate.ts";
import { originOf, routeOn } from "#client/parts/routeOn.ts";

// Android's plugin clears the history before the entry that restarted, so the page adds those entries again. An iPhone keeps them.
const reopenBefore = Effect.fnUntraced(function* (origin: string, addresses: readonly string[]) {
	const { history } = yield* PhonePlugins;
	if (history.canGoBack()) {
		return;
	}
	for (const before of addresses.flatMap((address) => routeOn(origin, { origin, route: address }) ?? [])) {
		window.history.replaceState(null, "", before);
		window.history.pushState(null, "", before);
	}
});

// Only the update that was started reopens the route, found by the checksum of its archive, and only once. The page that started it with
// the app may have marked the link that launched the app as handled before it ended, so the new page opens that link after the route.
export const reopenRoute = Effect.fnUntraced(function* (running: string) {
	const saved = yield* routeAfterUpdate.take;
	if (saved?.archive !== running) {
		return;
	}
	const origin = originOf(window.location);
	const route = saved.shown === undefined ? undefined : routeOn(origin, saved.shown);
	if (route !== undefined) {
		yield* reopenBefore(origin, saved.before ?? []);
		window.history.replaceState(null, "", route);
	}
	if (saved.atStart) {
		yield* leaveLaunchToThisPage;
	}
});
