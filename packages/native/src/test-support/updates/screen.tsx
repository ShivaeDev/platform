import { Effect, Fiber, type Scope } from "effect";
import { TestClock } from "effect/testing";
import { flushSync } from "react-dom";
import { startClient } from "@shivaedev/react/client/start.ts";
import { fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { type FakeUpdatesOptions, fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { type InstalledPhone, installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { storeUpdates } from "#client/parts/storeUpdates.ts";
import { updates } from "#client/parts/updates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { browserScreen } from "#test/browserScreen.ts";
import { notes } from "#test/notes.ts";
import type { NotesClient, Removals } from "#test/updates/removals.ts";
import type { reportReceiver } from "#test/updates/reportReceiver.ts";
import { StartedPage } from "#test/updates/StartedPage.tsx";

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
	readonly flickeringPages: Set<string>;
	host?: Host;
	phone?: InstalledPhone;
	readonly removals: Removals;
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

export function driver({ phone }: UpdatesStory, tell: (line: string) => void) {
	return phone?.driver(tell) ?? browserScreen(tell);
}

export const settles = Effect.fnUntraced(function* (story: UpdatesStory) {
	yield* driver(story, () => undefined).settle();
});

// A blank page draws nothing, and a flickering one takes back what it drew before a second has passed.
const starts = Effect.fnUntraced(function* (story: UpdatesStory, { app, running }: Updates, client: NotesClient) {
	const root = yield* startNative(app, () => startClient(<StartedPage blank={story.blankPages.has(running())} client={client} />), {
		storeUpdates,
		updates,
	});
	if (story.flickeringPages.has(running())) {
		yield* Effect.forkScoped(
			Effect.delay(
				Effect.sync(() => flushSync(() => root.render(null))),
				"500 millis",
			),
		);
	}
	return root;
});

export const install = Effect.fnUntraced(function* (story: UpdatesStory, given: Updates, host: Host, system: PhoneSystem) {
	const phone = yield* installedPhone({
		app: given.app,
		client: () => Effect.succeed(story.removals.watched),
		host: host.url,
		login: LOGIN,
		parts: [story.store],
		start: (client) => starts(story, given, client),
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
