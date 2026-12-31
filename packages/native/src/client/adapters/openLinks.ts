import { Effect } from "effect";
import { handleLaunch, launchHandled } from "#client/adapters/launchMark.ts";
import { launchLink, listen } from "#client/adapters/phoneCalls.ts";
import { linkPath } from "#client/linkPath.ts";
import type { NativeApp } from "#NativeApp.ts";

// The page starts on the link that launched the app, and later links add a page to go back from. The router reads both from the history. The
// browser tells nobody of an entry that a page adds itself, and Effect UI's router listens for `popstate` alone, so that event follows.
export const openLinks = Effect.fn("Native.openLinks")(function* (app: NativeApp) {
	let started = false;
	function open(link: string) {
		const path = linkPath(app, link);
		const { hash, pathname, search } = window.location;
		if (path === undefined || path === `${pathname}${search}${hash}`) {
			return;
		}
		if (started) {
			window.history.pushState(null, "", path);
			window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
		} else {
			window.history.replaceState(null, "", path);
		}
	}
	const launch = yield* launchLink;
	// The phone still names a link after the page reloads, an iPhone even the latest one, when the person may be elsewhere in the app.
	if (!(yield* launchHandled)) {
		if (launch !== undefined) {
			open(launch);
		}
		yield* handleLaunch;
	}
	yield* listen(({ app: phone }) => phone.addListener("appUrlOpen", ({ url }) => open(url)));
	started = true;
});
