import type { BundleInfo } from "@capgo/capacitor-updater";
import type { WebViewHistory } from "#native/webViewHistory.ts";

// `runs` is the version that the page knows of itself, which a script that installs a page cannot choose as it chooses the label.
export type Held = BundleInfo & { readonly name: string; readonly runs: string };

export interface Page {
	readonly archive: string;
	readonly checksum: string;
	readonly name: string;
	readonly sessionKey: string;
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
	history: WebViewHistory | undefined;
	installed: { readonly name: string; readonly version: string };
	installedBuild: number;
	offline: boolean;
	readonly published: Map<string, Page>;
	refusesRestarts: boolean;
	readonly restarts: string[];
	storeOpened: boolean;
}
