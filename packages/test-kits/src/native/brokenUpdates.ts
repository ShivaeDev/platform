import type { StorePlugins } from "@shivaedev/native/client/parts/StorePlugins.ts";

export type BrokenPlugin = "refuses" | "silent";

// The store's plugin on a phone where it does not work: every call is refused, or never answered.
export function brokenUpdates(broken: BrokenPlugin): StorePlugins["updates"] {
	function call() {
		return broken === "silent" ? Promise.race<never>([]) : Promise.reject(new Error('"AppUpdate" plugin is not implemented on this phone'));
	}
	return { addListener: call, completeFlexibleUpdate: call, getAppUpdateInfo: call, openAppStore: call, startFlexibleUpdate: call };
}
