import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

export const nativeApp = defineNativeApp({
	...notes.app,
	appScheme: true,
	association: { ...notes.association, links: ["/join/*", "/reset-password"] },
});
