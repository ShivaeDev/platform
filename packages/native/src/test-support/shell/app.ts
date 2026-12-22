import { Effect } from "effect";
import { vi } from "vitest";
import type { InstalledPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import type { NotesServer } from "#test/shell/openHost.ts";

export interface Shell {
	app: ShellApp;
	host?: NotesServer;
	phone?: InstalledPhone;
	silence?: Effect.Success<ReturnType<InstalledPhone["silences"]>>;
	slowAnswer?: Effect.Effect<void>;
}

export function silenceOf({ silence }: Shell) {
	if (silence === undefined) {
		throw new Error("No plugin is silent");
	}
	return silence;
}

export function phoneOf({ phone }: Shell) {
	if (phone === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return phone;
}

export function hostOf({ host }: Shell) {
	if (host === undefined) {
		throw new Error("No host is running; give the story an installed trait");
	}
	return host;
}

// The oldest iPhone the projects support has no URL.parse. It has no URL.canParse either, but the host in this process asks for that one.
export const olderWebView = Effect.acquireRelease(
	Effect.sync(() => {
		class OlderUrl extends URL {}
		Object.defineProperty(OlderUrl, "parse", { value: undefined });
		vi.stubGlobal("URL", OlderUrl);
	}),
	() => Effect.sync(() => vi.unstubAllGlobals()),
);
