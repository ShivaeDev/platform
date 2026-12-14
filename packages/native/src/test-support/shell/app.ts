import { Effect, Exit, type Layer, Scope } from "effect";
import type { Root } from "react-dom/client";
import { vi } from "vitest";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import type { FakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { notesClient } from "#test/shell/client/startApp.tsx";
import { startPhone } from "#test/shell/client/startPhone.tsx";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import type { NotesServer } from "#test/shell/openHost.ts";

interface Running {
	readonly container: HTMLElement;
	readonly root: Root;
	readonly watched: Effect.Success<ReturnType<typeof connectionActivity>>;
}

export interface Shell {
	app: ShellApp;
	host?: NotesServer;
	page?: Scope.Closeable | undefined;
	phone?: FakePhone;
	running?: Running | undefined;
	silence?: Effect.Success<ReturnType<FakePhone["silences"]>>;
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

export function runningOf({ running }: Shell) {
	if (running === undefined) {
		throw new Error("The app is not running");
	}
	return running;
}

export const close = Effect.fnUntraced(function* (shell: Shell) {
	const { page, running } = shell;
	shell.page = undefined;
	shell.running = undefined;
	if (running !== undefined) {
		yield* act(Effect.sync(() => running.root.unmount()));
		running.container.remove();
	}
	if (page !== undefined) {
		yield* Scope.close(page, Exit.void);
	}
});

export function driver(shell: Shell, tell: (line: string) => void) {
	const { container, watched } = runningOf(shell);
	return screenDriver({
		act: reactAct,
		activity: watched.activity(),
		pending: () => container.querySelector('[role="status"]') !== null,
		root: container,
		sync: watched.sync,
		tell,
		transport: phoneOf(shell).pending,
	});
}

// Opens the app through its own phone entry. A start that fails leaves the scope of the page open, as an entry that offers a retry does.
export const start = Effect.fnUntraced(function* (shell: Shell, phone: Layer.Layer<never> = phoneOf(shell).layer) {
	const container = document.createElement("div");
	document.body.append(container);
	shell.page ??= yield* Scope.make();
	const watched = yield* connectionActivity(notesClient);
	const root = yield* act(startPhone(container, shell.app, watched.app).pipe(Effect.provide(phone), Scope.provide(shell.page))).pipe(
		Effect.onError(() => Effect.sync(() => container.remove())),
	);
	shell.running = { container, root, watched };
});

// The oldest iPhone the projects support has no URL.parse. It has no URL.canParse either, but the host in this process asks for that one.
export const olderWebView = Effect.acquireRelease(
	Effect.sync(() => {
		class OlderUrl extends URL {}
		Object.defineProperty(OlderUrl, "parse", { value: undefined });
		vi.stubGlobal("URL", OlderUrl);
	}),
	() => Effect.sync(() => vi.unstubAllGlobals()),
);
