import { Effect, type Scope } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type Browser, openBrowser } from "#test/notes/openBrowser.tsx";
import { type Host, openHost } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import { personVerbs } from "#test/notes/personVerbs.ts";
import { phoneVerbs } from "#test/notes/phoneVerbs.ts";
import { serverVerbs } from "#test/notes/serverVerbs.ts";

export interface World {
	readonly browserOf: (person: Person) => Effect.Effect<Browser, Error, Scope.Scope>;
	readonly browsers: Map<Person, Browser>;
	readonly host: Host;
	tell: (line: string) => void;
}

export const notesApp = storyKit({
	clock: "test",
	*create() {
		const host = yield* openHost;
		const browsers = new Map<Person, Browser>();
		const world: World = {
			browserOf: Effect.fnUntraced(function* (person) {
				const browser = browsers.get(person) ?? (yield* openBrowser(host, (line) => world.tell(`${person}: ${line}`)));
				browsers.set(person, browser);
				return browser;
			}),
			browsers,
			host,
			tell: () => undefined,
		};
		return world;
	},
	inspect: ({ browsers }) =>
		Object.fromEntries([...browsers].map(([person, browser]) => [person, browser.tabs.map(({ view }) => view.container.textContent)])),
	name: "a notes app",
	stages: ["server", "browser", "screen"],
	verbs: (world, story) => {
		world.tell = story.tell;
		return {
			alice: personVerbs(world, "alice"),
			alicesPhone: phoneVerbs(world, "alice"),
			bob: personVerbs(world, "bob"),
			theServer: serverVerbs(world),
		};
	},
});
