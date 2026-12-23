import { expectTypeOf } from "vitest";
import type { CollectedData } from "#CollectedData.ts";
import type { DeclaredApp } from "#DeclaredApp.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import type { NativeApp } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";

interface TabBarColors {
	readonly background: string;
	readonly badge?: string;
	readonly badgeText?: string;
	readonly inactive: string;
	readonly tint: string;
}

expectTypeOf(defineNativeApp(notes.app)).toEqualTypeOf<DeclaredApp<never>>();
expectTypeOf(defineNativeApp({ ...notes.app, parts: { haptics: true } })).toEqualTypeOf<DeclaredApp<"haptics">>();
expectTypeOf(defineNativeApp({ ...notes.app, parts: { haptics: true } })).toExtend<NativeApp>();
expectTypeOf<NativeApp>().toEqualTypeOf<{
	readonly association?: {
		readonly appleTeam: string;
		readonly links?: readonly [`/${string}`, ...`/${string}`[]];
		readonly playCertificates: readonly string[];
	};
	readonly appScheme?: true;
	readonly background: string;
	readonly collects: readonly (typeof CollectedData.Type)[];
	readonly icon: string;
	readonly id: string;
	readonly ios?: {
		readonly entitlements?: Readonly<Record<string, boolean | string | readonly string[]>>;
		readonly purposes?: Readonly<Record<string, string>>;
		readonly widgets?: string;
	};
	readonly mark: string;
	readonly name: string;
	readonly origin: string;
	readonly parts?: {
		readonly haptics?: true;
		readonly push?: {
			readonly actions?: Readonly<Record<string, readonly { readonly id: string; readonly opens?: true; readonly title: string }[]>>;
			readonly channel: string;
		};
		readonly storeUpdates?: true;
		readonly tabBar?: { readonly dark: TabBarColors; readonly light: TabBarColors };
		readonly updates?: { readonly minimumBuild: { readonly android: number; readonly ios: number }; readonly publicKey: string };
	};
}>();

defineNativeApp({
	appScheme: true,
	association: { appleTeam: "ABCDE12345", links: ["/join/*", "/reset-password"], playCertificates: [] },
	background: "#0d1117",
	collects: ["Name", "EmailAddress", "UserID"],
	icon: "native/icon.png",
	id: "com.example.notes",
	ios: notes.ios,
	mark: "native/mark.png",
	name: "Notes",
	origin: "https://notes.example.com",
	parts: { haptics: true, storeUpdates: true, tabBar: notes.parts.tabBar, updates: notes.parts.updates },
});

// @ts-expect-error The collected data is named in Apple's words.
defineNativeApp({ ...notes.app, collects: ["Email"] });

// @ts-expect-error An app without a scheme leaves the key out.
defineNativeApp({ ...notes.app, appScheme: false });

// @ts-expect-error A part the app does without is left out.
defineNativeApp({ ...notes.app, parts: { haptics: false } });

// @ts-expect-error The bar needs its colors, because Android draws a white one without them.
defineNativeApp({ ...notes.app, parts: { tabBar: true } });

// @ts-expect-error The bar has colors for both themes of the page.
defineNativeApp({ ...notes.app, parts: { tabBar: { dark: notes.parts.tabBar.dark } } });

// @ts-expect-error Updates need the first build of each store that takes them.
defineNativeApp({ ...notes.app, parts: { updates: { publicKey: notes.parts.updates.publicKey } } });

// @ts-expect-error A part is named as the package names it.
defineNativeApp({ ...notes.app, parts: { haptic: true } });

// @ts-expect-error An entitlement is true or false, a text or a list of texts, as in Xcode.
defineNativeApp({ ...notes.app, ios: { entitlements: { "com.apple.developer.healthkit": 1 } } });

// @ts-expect-error A link is a path on the host, not a URL.
defineNativeApp({ ...notes.app, association: { ...notes.association, links: ["https://notes.example.com/join"] } });

// @ts-expect-error An app that opens no links leaves the key out.
defineNativeApp({ ...notes.app, association: { ...notes.association, links: [] } });

// @ts-expect-error The Play certificates are named even while there are none.
defineNativeApp({ ...notes.app, association: { appleTeam: "ABCDE12345" } });
