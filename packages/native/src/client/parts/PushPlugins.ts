import { registerPlugin } from "@capacitor/core";
import { PushNotifications, type PushNotificationsPlugin } from "@capacitor/push-notifications";
import { Context } from "effect";
import type { ListedKind } from "#client/phoneSettings.ts";
import { NATIVE_PUSH } from "#nativePush.ts";

// What the phone keeps of a registration. The key is missing until the app has asked the person for the first time, and Android's settings
// can turn notifications off where the phone knows no permission for them.
export interface KeptPush {
	readonly allowed: boolean;
	readonly apns?: string;
	readonly key?: string;
	readonly starts?: string | null;
}

// The generated projects hold this plugin themselves, because the key has to be there for native code that runs without the page.
export interface NativePush {
	readonly list: (all: { readonly kinds: readonly ListedKind[] }) => Promise<void>;
	readonly make: () => Promise<KeptPush>;
	readonly openSettings: () => Promise<void>;
	readonly read: () => Promise<KeptPush>;
}

export interface PushPlugins {
	readonly kept: NativePush;
	readonly notifications: Pick<PushNotificationsPlugin, "addListener" | "checkPermissions" | "register" | "requestPermissions">;
}

const kept = registerPlugin<NativePush>(NATIVE_PUSH);

export const PushPlugins = Context.Reference<PushPlugins>("@shivaedev/native/PushPlugins", {
	defaultValue: () => ({ kept, notifications: PushNotifications }),
});
