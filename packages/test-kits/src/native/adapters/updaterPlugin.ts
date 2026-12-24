import { AppUpdateAvailability } from "@capgo/capacitor-updater";
import type { UpdatePlugins } from "@shivaedev/native/client/parts/UpdatePlugins.ts";
import { BUILTIN, bundleOf } from "#native/bundleOf.ts";
import type { Held, UpdaterState } from "#native/UpdaterState.ts";

// @capgo/capacitor-updater as far as the part uses it. `answer` runs each call as the phone does.
export function updaterPlugin(state: UpdaterState, answer: <A>(call: () => A) => Promise<A>): UpdatePlugins["updater"] {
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
		download: ({ checksum = "", sessionKey = "", url, version }) =>
			answer(() => {
				const page = state.published.get(url);
				// The plugin's native code installs only an archive that the private key sealed, whoever asks for it, and keeps the SHA-256 of
				// what it unpacked as the bundle's checksum.
				if (page?.checksum !== checksum || page.sessionKey !== sessionKey) {
					throw new Error("Session key required when public key is present");
				}
				const whole = !(state.offline || state.damaged);
				state.downloads += 1;
				const id = `bundle-${state.downloads}`;
				const status = whole ? "pending" : "error";
				const bundle: Held = { checksum: page.archive, downloaded: "", id, name: page.name, status, version };
				state.held.set(id, bundle);
				if (!whole) {
					throw new Error(`Failed to download from: ${url}`);
				}
				return bundle;
			}),
		// Apple's lookup, which finds only an app that is public.
		getAppUpdateInfo: () =>
			answer(() => ({
				currentVersionCode: String(state.installedBuild),
				currentVersionName: "1.0.0",
				updateAvailability: AppUpdateAvailability.UNKNOWN,
				...(state.public ? { availableVersionName: "1.0.0" } : {}),
			})),
		getBuiltinVersion: () => answer(() => ({ version: state.installed.version })),
		getFailedUpdate: () =>
			answer(() => {
				const bundle = state.failed;
				state.failed = undefined;
				return bundle === undefined ? null : { bundle };
			}),
		list: () => answer(() => ({ bundles: [...state.held.values()] })),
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
				if (state.refusesRestarts || state.held.get(id)?.status !== "pending") {
					throw new Error(`Update failed, id ${id} does not exist.`);
				}
				restartInto(id);
			}),
	};
}
