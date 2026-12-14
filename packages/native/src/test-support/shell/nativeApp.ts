import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

// The declaration as a page reads it once it has loaded.
export function nativeApp() {
	return defineNativeApp({
		...notes.app,
		appScheme: true,
		association: { ...notes.association, links: ["/join/*", "/reset-password"] },
	});
}

export type ShellApp = ReturnType<typeof nativeApp>;
