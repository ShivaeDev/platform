import type { BundleInfo } from "@capgo/capacitor-updater";
import { Effect } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import type { PageUpdater } from "#client/parts/adapters/pageUpdater.ts";
import { routeAfterUpdate, shownRoute } from "#client/parts/routeAfterUpdate.ts";
import type { ShownRoute } from "#client/parts/routeOn.ts";

// The app stays on the screen until the phone has loaded the started page, so its router must not hear of this address. Routers listen by
// replacing the methods of window.history, not those of its prototype.
function setAddress(address: string) {
	History.prototype.replaceState.call(window.history, window.history.state, "", address);
}

// Reads the route only when it runs, because the person goes on using the app between the download and the restart. The phone opens the
// started page at the page's bare origin. That replaces the history's current entry when the entry has the same address, and adds one
// otherwise, which would leave this screen twice in the history. An iPhone takes the origin with a slash after it for another address.
export const restartInto = Effect.fnUntraced(function* (updater: PageUpdater, page: BundleInfo) {
	const { history } = yield* PhonePlugins;
	const shown = shownRoute();
	yield* routeAfterUpdate.write({ archive: page.checksum, atStart: false, before: history.addressesBefore(), shown });
	setAddress(shown.origin);
	const start = window.location.href;
	yield* Effect.onError(updater.startPage(page), () =>
		Effect.sync(() => {
			if (window.location.href === start) {
				setAddress(shown.route);
			}
		}),
	);
});

export const startInto = Effect.fnUntraced(function* (updater: PageUpdater, page: BundleInfo, left: ShownRoute | undefined) {
	yield* routeAfterUpdate.write({ archive: page.checksum, atStart: true, ...(left === undefined ? {} : { shown: left }) });
	yield* updater.startPage(page);
});
