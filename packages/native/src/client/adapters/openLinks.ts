import { Effect } from "effect";
import { launchLink, listen } from "#client/adapters/phoneCalls.ts";
import { linkPath } from "#client/linkPath.ts";
import type { NativeApp } from "#NativeApp.ts";

const LAUNCH_HANDLED = "@shivaedev/native/launch-handled";

export const leaveLaunchToThisPage = Effect.sync(() => window.sessionStorage.removeItem(LAUNCH_HANDLED));

// The page starts on the link that launched the app, and later links add a page to go back from. The router reads both from the history.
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
		} else {
			window.history.replaceState(null, "", path);
		}
	}
	const launch = yield* launchLink;
	// The phone still names a link after the page reloads, an iPhone even the latest one, when the person may be elsewhere in the app.
	if (window.sessionStorage.getItem(LAUNCH_HANDLED) === null) {
		if (launch !== undefined) {
			open(launch);
		}
		window.sessionStorage.setItem(LAUNCH_HANDLED, "true");
	}
	yield* listen(({ app: phone }) => phone.addListener("appUrlOpen", ({ url }) => open(url)));
	started = true;
});
