import { SecureStorage, type SecureStoragePlugin } from "@aparajita/capacitor-secure-storage";
import { App, type AppPlugin } from "@capacitor/app";
import { Capacitor, type CapacitorGlobal, SystemBars } from "@capacitor/core";
import { Context } from "effect";

export interface PhonePlugins {
	readonly app: Pick<AppPlugin, "addListener" | "getLaunchUrl" | "minimizeApp">;
	readonly bars: Pick<typeof SystemBars, "setStyle">;
	readonly platform: Pick<CapacitorGlobal, "getPlatform" | "isNativePlatform">;
	readonly storage: Pick<SecureStoragePlugin, "get" | "remove" | "set">;
}

// The phone's own plugins unless a story provides a phone of its own.
export const PhonePlugins = Context.Reference<PhonePlugins>("@shivaedev/native/PhonePlugins", {
	defaultValue: () => ({ app: App, bars: SystemBars, platform: Capacitor, storage: SecureStorage }),
});
