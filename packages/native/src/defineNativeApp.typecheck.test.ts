import { expectTypeOf } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import type { NativeApp } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";

expectTypeOf(defineNativeApp(notes.app)).toEqualTypeOf<NativeApp>();
expectTypeOf<NativeApp>().toEqualTypeOf<{
	readonly association?: {
		readonly appleTeam: string;
		readonly links?: readonly [`/${string}`, ...`/${string}`[]];
		readonly playCertificates: readonly string[];
	};
	readonly id: string;
	readonly origin: string;
}>();

defineNativeApp({
	association: { appleTeam: "ABCDE12345", links: ["/join/*", "/reset-password"], playCertificates: [] },
	id: "com.example.notes",
	origin: "https://notes.example.com",
});

// @ts-expect-error A link is a path on the host, not a URL.
defineNativeApp({ ...notes.app, association: { ...notes.association, links: ["https://notes.example.com/join"] } });

// @ts-expect-error An app that opens no links leaves the key out.
defineNativeApp({ ...notes.app, association: { ...notes.association, links: [] } });

// @ts-expect-error The Play certificates are named even while there are none.
defineNativeApp({ ...notes.app, association: { appleTeam: "ABCDE12345" } });
