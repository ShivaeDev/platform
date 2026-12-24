import type { BundleInfo } from "@capgo/capacitor-updater";
import type { WebViewHistory } from "#native/webViewHistory.ts";

export type Held = BundleInfo & { readonly name: string };

export interface Page {
	readonly archive: string;
	readonly checksum: string;
	readonly name: string;
	readonly sessionKey: string;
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
	leftFor: string | undefined;
	offline: boolean;
	readonly public: boolean;
	readonly published: Map<string, Page>;
	refusesRestarts: boolean;
	readonly restarts: string[];
	storeOpened: boolean;
}
