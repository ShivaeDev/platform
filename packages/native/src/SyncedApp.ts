import type { NativeApp } from "#NativeApp.ts";

// What one run of sync generates the projects for: the declared app, and for a development build the host on this computer it talks to.
export interface SyncedApp {
	readonly app: NativeApp;
	readonly host: string | undefined;
}
