import type { Effect, Layer } from "effect";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import type { WebViewHistory } from "#native/webViewHistory.ts";

// The plugin of one optional part, which a fake phone has only when its story gives it one. What it adds to the safe area at the bottom of an
// iPhone's page is in pixels, and `build` is the number of the installed store build. It hears the path of each request that the page sends
// its host, says the methods of the plugin that the installed build has, reopens when the phone has ended the app and opens it again, turns around a turn of the phone, takes the theme that the page
// gives an iPhone's tab bars, and has its tabs watched for a tap on the selected one when the page asks Android to.
export interface FakePart {
	readonly addsToBottom?: () => number;
	readonly build?: () => number;
	readonly hostRequested?: (path: string) => void;
	readonly layer: (system: PhoneSystem, history: WebViewHistory) => Layer.Layer<never>;
	readonly plugin?: { readonly methods: readonly string[]; readonly name: string };
	readonly reopens?: () => void;
	readonly tabBarTheme?: (dark: boolean) => void;
	readonly turns?: (turn: Effect.Effect<void>) => Effect.Effect<void>;
	readonly watchTabs?: (tapped: (index: number) => void) => void;
}
