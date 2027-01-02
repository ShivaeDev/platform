import { Effect, Exit, Fiber, Layer, Scope } from "effect";
import { TestClock } from "effect/testing";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { type FakeUpdatesOptions, fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { type InstalledPhone, installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { storeUpdates } from "#client/parts/storeUpdates.ts";
import { updates } from "#client/parts/updates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";
import { type inBrowser, type NotesHost, oneScreen } from "#test/oneScreen.ts";
import type { reportReceiver } from "#test/updates/reportReceiver.ts";

const FIRST_LIMIT = "3 seconds";
export const LOGIN = "alice-signed-credential";

const notesApp = defineNativeApp({
	...notes.app,
	appScheme: true,
	parts: { storeUpdates: true, updates: { ...notes.parts.updates, minimumBuild: { android: 3, ios: 3 } } },
});

type Updates = Effect.Success<ReturnType<typeof newUpdates>>;

export function newUpdates(options: Pick<FakeUpdatesOptions<"updates">, "broken" | "build" | "public">) {
	return fakeUpdates({ app: notesApp, ...options });
}

export function newStore() {
	return fakeStore({ app: notesApp });
}

export type Host = Effect.Success<ReturnType<typeof reportReceiver>>;

export type Publication = Parameters<Updates["publishes"]>[1] & { readonly blank?: boolean; readonly flickers?: boolean };

export interface UpdatesStory {
	readonly blankPages: Set<string>;
	browser?: Effect.Success<ReturnType<typeof inBrowser>>;
	readonly flickeringPages: Set<string>;
	host?: Host;
	readonly notes: NotesHost;
	phone?: InstalledPhone;
	silent: boolean;
	readonly store: ReturnType<typeof fakeStore>;
	takesReports: boolean;
	updates?: Updates;
}

export function openOf({ host, phone, updates: given }: UpdatesStory) {
	if (host === undefined || phone === undefined || given === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return { host, phone, updates: given };
}

export function driver(story: UpdatesStory, tell: (line: string) => void) {
	return story.browser?.(tell) ?? phoneOf(story).driver(tell);
}

export const settles = Effect.fnUntraced(function* (story: UpdatesStory) {
	yield* driver(story, () => undefined).settle();
});

export function removingNotes({ api, client }: NotesHost) {
	return oneScreen(client, (h) => Button(h, "Remove note", { runs: send(api.notes.remove, { id: 1 }) }));
}

// Takes back what it drew before a second has passed.
const flickers = Effect.fnUntraced(function* (app: Layer.Layer<never>) {
	const drawn = yield* Scope.fork(yield* Effect.scope);
	yield* Layer.buildWithScope(app, drawn);
	yield* Effect.forkScoped(Effect.delay(Scope.close(drawn, Exit.void), "500 millis"));
});

function starts(story: UpdatesStory, { app, running }: Updates) {
	const page = Layer.suspend(() => {
		if (story.blankPages.has(running())) {
			return Layer.empty;
		}
		const drawn = openApp(removingNotes(story.notes));
		return story.flickeringPages.has(running()) ? Layer.effectDiscard(flickers(drawn)) : drawn;
	});
	return Layer.unwrap(startNative(app, () => page, { storeUpdates, updates }));
}

export const install = Effect.fnUntraced(function* (story: UpdatesStory, given: Updates, host: Host, system: PhoneSystem) {
	const phone = yield* installedPhone({
		app: given.app,
		host: host.url,
		login: LOGIN,
		parts: [story.store],
		start: () => starts(story, given),
		system,
		updates: given,
	});
	story.host = host;
	story.phone = phone;
	story.updates = given;
	yield* waitsForUpdater(story, phone.opens());
});

// A silent updater holds up each start for as long as the app waits for its first answer.
export const waitsForUpdater = Effect.fnUntraced(function* <E>({ silent }: UpdatesStory, opening: Effect.Effect<void, E, Scope.Scope>) {
	if (!silent) {
		return yield* opening;
	}
	const waiting = yield* Effect.forkChild(opening);
	yield* untilTimer(FIRST_LIMIT);
	yield* TestClock.adjust(FIRST_LIMIT);
	return yield* Fiber.join(waiting);
});

export function restartCount({ updates: given }: UpdatesStory) {
	return given?.restarts().length ?? 0;
}

export function routeShown() {
	const { hash, pathname, search } = window.location;
	return `${pathname}${search}${hash}`;
}
