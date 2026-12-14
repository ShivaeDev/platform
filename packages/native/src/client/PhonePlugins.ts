import { SecureStorage, type SecureStoragePlugin } from "@aparajita/capacitor-secure-storage";
import { App, type AppPlugin } from "@capacitor/app";
import { Capacitor, type CapacitorGlobal, registerPlugin, SystemBars } from "@capacitor/core";
import { Context } from "effect";
import { NATIVE_PAGE } from "#nativePage.ts";

// The generated Android project holds this plugin itself, in its MainActivity. An iPhone needs none, because WebKit follows the page.
export interface NativePage {
	readonly show: (page: { readonly background: string; readonly dark: boolean }) => Promise<void>;
}

export interface PhonePlugins {
	readonly app: Pick<AppPlugin, "addListener" | "getLaunchUrl" | "minimizeApp">;
	readonly bars: Pick<typeof SystemBars, "setStyle">;
	readonly page: NativePage;
	readonly platform: Pick<CapacitorGlobal, "getPlatform" | "isNativePlatform">;
	readonly storage: Pick<SecureStoragePlugin, "get" | "remove" | "set">;
}

const page = registerPlugin<NativePage>(NATIVE_PAGE);

// The phone's own plugins unless a story provides a phone of its own.
export const PhonePlugins = Context.Reference<PhonePlugins>("@shivaedev/native/PhonePlugins", {
	defaultValue: () => ({ app: App, bars: SystemBars, page, platform: Capacitor, storage: SecureStorage }),
});
