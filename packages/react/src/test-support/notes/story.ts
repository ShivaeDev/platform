import { Effect, type Scope } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { type AppParts, appParts } from "#test/notes/appParts.ts";
import { appVerbs } from "#test/notes/appVerbs.ts";
import { browserDevice, installedDevice } from "#test/notes/devices.ts";
import { notesInMemory } from "#test/notes/inMemory.ts";
import { type Browser, openBrowser } from "#test/notes/openBrowser.tsx";
import { type Host, openHost } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import { personVerbs } from "#test/notes/personVerbs.ts";
import { phoneVerbs } from "#test/notes/phoneVerbs.ts";
import { serverVerbs } from "#test/notes/serverVerbs.ts";
import { storageWork } from "#test/notes/storageWork.ts";

export interface World {
	readonly browserOf: (person: Person) => Effect.Effect<Browser, Error, Scope.Scope>;
	readonly browsers: Map<Person, Browser>;
	readonly host: Host;
	readonly installs: (person: Person) => Effect.Effect<Browser, Error, Scope.Scope>;
	readonly parts: AppParts;
	tell: (line: string) => void;
}

export const openWorld = Effect.fnUntraced(function* (host: Host) {
	const clock = yield* watchedClock;
	const stored = yield* storageWork;
	const parts = appParts();
	const browsers = new Map<Person, Browser>();
	function settingOf(person: Person) {
		return { clock, host, parts, stored, tell: (line: string) => world.tell(`${person}: ${line}`) };
	}
	const world: World = {
		browserOf: Effect.fnUntraced(function* (person) {
			const browser = browsers.get(person) ?? (yield* openBrowser(settingOf(person), yield* browserDevice(host)));
			browsers.set(person, browser);
			return browser;
		}),
		browsers,
		host,
		installs: Effect.fnUntraced(function* (person) {
			const app = yield* openBrowser(settingOf(person), yield* installedDevice(host, person));
			browsers.set(person, app);
			return app;
		}),
		parts,
		tell: () => undefined,
	};
	return world;
});

export function screensIn({ browsers }: World) {
	return Object.fromEntries(
		[...browsers].map(([person, browser]) => [
			person,
			browser.tabs.map(({ noticesIn, view }) => `${view.container.textContent}${noticesIn()?.textContent ?? ""}`),
		]),
	);
}

export function appStoryVerbs(world: World) {
	return {
		alice: personVerbs(world, "alice"),
		alicesPhone: phoneVerbs(world, "alice"),
		bob: personVerbs(world, "bob"),
		theApp: appVerbs(world),
		theServer: serverVerbs(world),
	};
}

export const STAGES = ["server", "browser", "screen"] as const;

export const notesApp = storyKit({
	clock: "test",
	*create() {
		return yield* openWorld(yield* openHost(notesInMemory));
	},
	inspect: screensIn,
	name: "a notes app",
	stages: STAGES,
	verbs: (world, story) => {
		world.tell = story.tell;
		return appStoryVerbs(world);
	},
});
