import type { UpdatePlugins } from "@shivaedev/native/client/parts/UpdatePlugins.ts";
import { BUILTIN, bundleOf } from "#native/bundleOf.ts";
import type { Held, UpdaterState } from "#native/UpdaterState.ts";

// @capgo/capacitor-updater as far as the part uses it. `answer` runs each call as the phone does, and `listed` hears that the app read the
// pages the phone holds.
export function updaterPlugin(state: UpdaterState, answer: <A>(call: () => A) => Promise<A>, listed: () => void): UpdatePlugins["updater"] {
	function restartInto(id: string) {
		state.current = id;
		state.restarts.push(bundleOf(state, id).name);
	}
	return {
		current: () => answer(() => ({ bundle: bundleOf(state, state.current), native: state.installed.version })),
		delete: ({ id }) =>
			answer(() => {
				if (id === state.current || !state.held.delete(id)) {
					throw new Error("The bundle was not deleted");
				}
			}),
		download: ({ checksum = "", url, version }) =>
			answer(() => {
				const page = state.published.get(url);
				const whole = page !== undefined && !state.offline && !state.damaged && page.archive === checksum;
				state.downloads += 1;
				const id = `bundle-${state.downloads}`;
				const bundle: Held = { checksum, downloaded: "", id, name: page?.name ?? "", status: whole ? "pending" : "error", version };
				state.held.set(id, bundle);
				if (!whole) {
					throw new Error(`Failed to download from: ${url}`);
				}
				return bundle;
			}),
		getBuiltinVersion: () => answer(() => ({ version: state.installed.version })),
		getFailedUpdate: () =>
			answer(() => {
				const bundle = state.failed;
				state.failed = undefined;
				return bundle === undefined ? null : { bundle };
			}),
		list: () =>
			answer(() => {
				listed();
				return { bundles: [...state.held.values()] };
			}),
		notifyAppReady: () =>
			answer(() => {
				const bundle = state.held.get(state.current);
				if (bundle !== undefined) {
					state.held.set(state.current, { ...bundle, status: "success" });
				}
				if (state.fallback !== state.current) {
					state.held.delete(state.fallback);
					state.fallback = state.current;
				}
				return { bundle: bundleOf(state, state.current) };
			}),
		openAppStore: () =>
			answer(() => {
				state.storeOpened = true;
			}),
		reset: ({ toLastSuccessful = false } = {}) =>
			answer(() => {
				state.fallback = toLastSuccessful ? state.fallback : BUILTIN;
				restartInto(state.fallback);
			}),
		set: ({ id }) =>
			answer(() => {
				if (state.held.get(id)?.status !== "pending") {
					throw new Error(`Update failed, id ${id} does not exist.`);
				}
				restartInto(id);
			}),
	};
}
