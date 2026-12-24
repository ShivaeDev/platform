import { App, type AppPlugin } from "@capacitor/app";
import { CapacitorUpdater, type CapacitorUpdaterPlugin } from "@capgo/capacitor-updater";
import { Context } from "effect";
import { hostFetch } from "#client/parts/adapters/hostFetch.ts";

export interface UpdatePlugins {
	readonly app: Pick<AppPlugin, "getInfo">;
	readonly fetch: (url: string, init: RequestInit) => Promise<Response>;
	readonly leaveFor: (url: string) => void;
	readonly updater: Pick<
		CapacitorUpdaterPlugin,
		| "current"
		| "delete"
		| "download"
		| "getAppUpdateInfo"
		| "getBuiltinVersion"
		| "getFailedUpdate"
		| "list"
		| "notifyAppReady"
		| "openAppStore"
		| "reset"
		| "set"
	>;
}

export const UpdatePlugins = Context.Reference<UpdatePlugins>("@shivaedev/native/UpdatePlugins", {
	defaultValue: () => ({ app: App, fetch: hostFetch, leaveFor: (url) => window.location.assign(url), updater: CapacitorUpdater }),
});
