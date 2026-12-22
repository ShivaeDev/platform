import { type Duration, Effect, type Scope } from "effect";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { WayBack } from "#test/notes/openDevice.ts";
import type { Page } from "#test/notes/page.ts";
import { passes } from "#test/notes/passes.ts";
import type { NotesApp, Person } from "#test/notes/story.ts";

export function networkVerbs(app: NotesApp, person: Person, page: Effect.Effect<Page, unknown, Scope.Scope>, tell: (line: string) => void) {
	return {
		comesBack: (way: WayBack) => {
			tell(`${person} comes back: ${way}`);
			return Effect.map(page, ({ device }) => device.comesBack(way));
		},
		connections: () => Effect.map(page, ({ device }) => device.connections()),
		entersTunnel: () => {
			tell(`${person} drives into a tunnel, and the connection dies without a word`);
			return Effect.map(page, ({ device }) => device.goesDeaf());
		},
		losesConnection: () => {
			tell(`${person} loses the connection`);
			return Effect.gen(function* () {
				const { device } = yield* page;
				app.network.get(person)?.disconnect();
				yield* device.isOffline;
			});
		},
		networkReturns: () => {
			tell(`${person}'s network works again`);
			return Effect.sync(() => app.network.get(person)?.online());
		},
		reconnects: () => {
			tell(`${person} is connected again`);
			app.network.get(person)?.online();
			const half = passes(app.pages, "500 millis");
			// The new connection is tried after half a second, and the open views ask again a second after they were cut off.
			return half.pipe(Effect.andThen(Effect.flatMap(page, ({ device }) => device.isOnline)), Effect.andThen(half));
		},
		untilOffline: () => Effect.flatMap(page, ({ device }) => device.isOffline),
		untilOnline: () => Effect.flatMap(page, ({ device }) => device.isOnline),
		waits: (duration: Duration.Input) => {
			tell(`${person} leaves the page open for ${duration}`);
			return passes(app.pages, duration);
		},
		waitsOut: (...waits: readonly Duration.Input[]) =>
			Effect.forEach(
				waits,
				(wait) => {
					tell(`${person}'s app waits ${wait} and tries again`);
					return Effect.andThen(untilTimer(wait), passes(app.pages, wait));
				},
				{ discard: true },
			),
	};
}
