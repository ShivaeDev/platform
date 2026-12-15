import { Effect } from "effect";
import { BUILTIN, bundleOf } from "#native/bundleOf.ts";
import type { UpdaterState } from "#native/UpdaterState.ts";

// What happens to the phone outside the app: another store build, whose plugin throws away what it downloaded when the number of the build
// is another one, the load of a page that it started, the refusal to start one, and the end of the wait for a page's start, which rolls back a page that did not confirm it.
export function phoneEvents(state: UpdaterState, nextPage: (name: string) => UpdaterState["installed"]) {
	return {
		installsStoreBuild: (number: number, name: string) =>
			Effect.sync(() => {
				if (number !== state.installedBuild) {
					state.held.clear();
					state.current = BUILTIN;
					state.fallback = BUILTIN;
				}
				state.installedBuild = number;
				state.installed = nextPage(name);
			}),
		loadsStartedPage: () =>
			Effect.suspend(() => {
				const { history } = state;
				return history === undefined
					? Effect.die(new Error("No page has restarted yet.\nhelp: Give these updates to fakePhone as one of its parts and start the app first."))
					: Effect.sync(history.opensStartedPage);
			}),
		phoneWaitsForPage: () =>
			Effect.sync(() => {
				const bundle = bundleOf(state, state.current);
				if (bundle.status === "success") {
					return false;
				}
				state.failed = bundle;
				state.held.delete(state.current);
				state.current = state.fallback;
				return true;
			}),
		refusesRestarts: (refuses: boolean) =>
			Effect.sync(() => {
				state.refusesRestarts = refuses;
			}),
	};
}
