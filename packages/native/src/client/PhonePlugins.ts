import { SecureStorage, type SecureStoragePlugin } from "@aparajita/capacitor-secure-storage";
import { App, type AppPlugin } from "@capacitor/app";
import { Capacitor, type CapacitorGlobal, type PluginListenerHandle, registerPlugin, SystemBars } from "@capacitor/core";
import { Context } from "effect";
import { type PageHistory, pageHistory } from "#client/pageHistory.ts";
import { NATIVE_PAGE } from "#nativePage.ts";

// The generated projects hold this plugin themselves. Only Android has to be shown the page's color, because WebKit follows the page, and
// only an iPhone has to say its own safe area, because iOS adds its tab bar to what the page reads, and to give its tab bar the page's theme.
// Both open a provider's sign-in page in the phone's browser. An iPhone answers with the link that led back, or with none once the person closed
// the page, and on Android the link opens the app like any other.
// Only Android has to open the share sheet, because its WebView has no navigator.share, and to watch the tabs, because its tab bar's plugin tells of a tap on the selected one only on an iPhone.
export interface NativePage {
	readonly addListener: (event: "selectedTabTap", listener: (tap: { readonly index: number }) => void) => Promise<PluginListenerHandle>;
	readonly openSignIn: (page: { readonly scheme: string; readonly url: string }) => Promise<{ readonly link?: string }>;
	readonly safeArea: () => Promise<{ readonly bottom: number }>;
	readonly share: (what: { readonly text: string; readonly title: string | undefined }) => Promise<void>;
	readonly shareFile: (file: { readonly base64: string; readonly name: string; readonly type: string }) => Promise<void>;
	readonly show: (page: { readonly background: string; readonly dark: boolean }) => Promise<void>;
	readonly tabBarTheme: (page: { readonly dark: boolean }) => Promise<void>;
	readonly watchTabs: () => Promise<void>;
}

interface PluginHeader {
	readonly methods: readonly { readonly name: string }[];
	readonly name: string;
}

export interface PhonePlugins {
	readonly app: Pick<AppPlugin, "addListener" | "getInfo" | "getLaunchUrl" | "minimizeApp">;
	readonly bars: Pick<typeof SystemBars, "setStyle">;
	readonly history: PageHistory;
	readonly page: NativePage;
	readonly platform: Pick<CapacitorGlobal, "getPlatform" | "isNativePlatform"> & { readonly PluginHeaders?: readonly PluginHeader[] };
	readonly storage: Pick<SecureStoragePlugin, "get" | "remove" | "set">;
}

const page = registerPlugin<NativePage>(NATIVE_PAGE);

// The phone's own plugins unless a story provides a phone of its own.
export const PhonePlugins = Context.Reference<PhonePlugins>("@shivaedev/native/PhonePlugins", {
	defaultValue: () => ({ app: App, bars: SystemBars, history: pageHistory, page, platform: Capacitor, storage: SecureStorage }),
});
