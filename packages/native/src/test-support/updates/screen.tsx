import { RegistryProvider } from "@effect/atom-react";
import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { createRoot, type Root } from "react-dom/client";
import type { FakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import { fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";
import type { BrokenPlugin } from "@shivaedev/test-kits/native/brokenCall.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { updates } from "#client/parts/updates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";
import { closeRun, openRun, type ScreenRun } from "#test/screenRun.ts";
import { DraftScreen } from "#test/updates/DraftScreen.tsx";
import type { Removals } from "#test/updates/removals.ts";
import type { reportReceiver } from "#test/updates/reportReceiver.ts";

const FIRST_LIMIT = "3 seconds";
export const LOGIN = "alice-signed-credential";

const notesApp = defineNativeApp({
	...notes.app,
	appScheme: true,
	parts: { updates: { ...notes.parts.updates, minimumBuild: { android: 3, ios: 3 } } },
});

type Updates = Effect.Success<ReturnType<typeof newUpdates>>;

export function newUpdates(build: number, broken?: BrokenPlugin) {
	return fakeUpdates({ app: notesApp, broken, build });
}

export type Host = Effect.Success<ReturnType<typeof reportReceiver>>;

export type Publication = Parameters<Updates["publishes"]>[1] & { readonly blank?: boolean; readonly flickers?: boolean };

export interface UpdatesStory {
	readonly blankPages: Set<string>;
	readonly flickeringPages: Set<string>;
	host?: Host;
	phone?: FakePhone;
	readonly removals: Removals;
	running?: ScreenRun | undefined;
	screen?: Root;
	silent: boolean;
	takesReports: boolean;
	updates?: Updates;
}

export function openOf({ host, phone, updates: given }: UpdatesStory) {
	if (host === undefined || phone === undefined || given === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return { host, phone, updates: given };
}

export function runningOf({ running }: UpdatesStory) {
	if (running === undefined) {
		throw new Error("The screen is not open; give the story an installed or web trait");
	}
	return running;
}

export function showScreen(container: HTMLElement, { removals }: UpdatesStory) {
	const root = createRoot(container);
	root.render(
		<RegistryProvider>
			<DraftScreen client={removals.client} />
		</RegistryProvider>,
	);
	return root;
}

export function driver(story: UpdatesStory, tell: (line: string) => void) {
	const { phone, removals, running, updates: given } = story;
	return screenDriver({
		act: reactAct,
		activity: removals.activity,
		pending: given?.pending ?? (() => false),
		root: running?.container ?? document.body,
		tell,
		transport: phone?.pending,
	});
}

export const settles = Effect.fnUntraced(function* (story: UpdatesStory) {
	yield* driver(story, () => undefined).settle();
});

// The page has stood long enough to count as started, and has asked the host. A flickering page takes back what it drew at once.
const starts = Effect.fnUntraced(function* (story: UpdatesStory) {
	if (story.flickeringPages.has(openOf(story).updates.running())) {
		yield* settles(story);
		yield* act(Effect.sync(() => story.screen?.render(null)));
	}
	for (const second of ["1 second", "1 second", "1 second"] as const) {
		yield* settles(story);
		yield* act(TestClock.adjust(second));
	}
	yield* settles(story);
});

export const close = Effect.fnUntraced(function* (story: UpdatesStory) {
	const { running } = story;
	story.running = undefined;
	if (running !== undefined) {
		yield* closeRun(running);
	}
});

const load = Effect.fnUntraced(function* (story: UpdatesStory) {
	const { phone, updates: given } = openOf(story);
	const opening = yield* Effect.forkChild(
		openRun(
			(container) =>
				startNative(
					given.app,
					() => {
						story.screen = story.blankPages.has(given.running()) ? createRoot(container) : showScreen(container, story);
						return story.screen;
					},
					{ updates },
				),
			phone.layer,
		),
	);
	if (story.silent) {
		yield* untilTimer(FIRST_LIMIT);
		yield* TestClock.adjust(FIRST_LIMIT);
	}
	story.running = yield* Fiber.join(opening);
});

export function restartCount({ updates: given }: UpdatesStory) {
	return given?.restarts().length ?? 0;
}

export const loadsStarted = Effect.fnUntraced(function* (story: UpdatesStory) {
	const { phone, updates: given } = openOf(story);
	yield* close(story);
	yield* given.loadsStartedPage();
	yield* phone.reloadsPage();
});

export const open = Effect.fnUntraced(function* (story: UpdatesStory) {
	const before = restartCount(story);
	yield* load(story);
	if (restartCount(story) > before) {
		yield* loadsStarted(story);
		yield* load(story);
	}
	yield* starts(story);
});

// The app starts again in the same WebView, with its history and the mark of the link that launched it.
export const reload = Effect.fnUntraced(function* (story: UpdatesStory) {
	yield* close(story);
	yield* openOf(story).phone.reloadsPage();
	yield* open(story);
});

export const reopen = Effect.fnUntraced(function* (story: UpdatesStory, link?: string) {
	yield* close(story);
	yield* openOf(story).phone.closesAndReopens(link);
	yield* open(story);
});

export function routeShown() {
	const { hash, pathname, search } = window.location;
	return `${pathname}${search}${hash}`;
}
