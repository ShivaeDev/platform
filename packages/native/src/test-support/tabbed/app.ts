import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

export const tabbedApp = defineNativeApp({ ...notes.app, appScheme: true, parts: { tabBar: notes.parts.tabBar } });
