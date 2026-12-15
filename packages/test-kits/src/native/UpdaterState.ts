import type { BundleInfo } from "@capgo/capacitor-updater";

export type Held = BundleInfo & { readonly name: string };

export interface Page {
	readonly archive: string;
	readonly name: string;
	readonly version: string;
}

// What the updater's plugin and the host know, which the verbs change and the plugin's calls read.
export interface UpdaterState {
	current: string;
	damaged: boolean;
	downloads: number;
	failed: Held | undefined;
	fallback: string;
	readonly held: Map<string, Held>;
	installed: { readonly name: string; readonly version: string };
	installedBuild: number;
	offline: boolean;
	readonly published: Map<string, Page>;
	readonly restarts: string[];
	storeOpened: boolean;
}
