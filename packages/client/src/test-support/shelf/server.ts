import { Deferred, Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";

// Stands in for what the app reads. Like a real one it never answers in the moment it is asked, and a story makes it slow, broken or empty-handed.
export function shelfServer() {
	const answers = new Map<string, Effect.Effect<string, NotFound>>();
	const held = new Map<string, Deferred.Deferred<void>>();
	const code: { fails?: string | undefined; held: Deferred.Deferred<void>; isHeld: boolean } = { held: Deferred.makeUnsafe<void>(), isHeld: false };
	const heard: string[] = [];
	function answer(name: string) {
		const said = answers.get(name) ?? Effect.succeed(`text of ${name}`);
		const waits = [...held].find(([start]) => name.startsWith(start))?.[1];
		return Effect.andThen(waits === undefined ? Effect.promise(() => Promise.resolve()) : Deferred.await(waits), said);
	}
	return {
		code: async () => {
			if (code.isHeld) {
				await Effect.runPromise(Deferred.await(code.held));
			}
			if (code.fails !== undefined) {
				throw new TypeError(code.fails);
			}
		},
		hears: (url: string, report: string) => {
			if (url.endsWith("/errors")) {
				heard.push(report);
			}
			return Promise.resolve(new Response(null, { status: 202 }));
		},
		isHoldingCode: () => code.isHeld,
		reads: Atom.family((name: string) => Atom.make(Effect.suspend(() => answer(name)))),
		verbs: {
			breaks: (name: string) => Effect.sync(() => answers.set(name, Effect.die(new Error(`${name} is broken`)))),
			breaksItsCode: (words: string) =>
				Effect.sync(() => {
					code.fails = words;
				}),
			hasAgain: (name: string) => Effect.sync(() => answers.delete(name)),
			hasHeardOf: () => Effect.sync(() => [...heard]),
			hasItsCodeAgain: () =>
				Effect.sync(() => {
					code.fails = undefined;
				}),
			holds: (start: string) => Effect.sync(() => held.set(start, Deferred.makeUnsafe<void>())),
			holdsItsCode: () =>
				Effect.sync(() => {
					code.isHeld = true;
				}),
			letsGo: (start: string) =>
				Effect.suspend(() => {
					const waiting = held.get(start);
					held.delete(start);
					return waiting === undefined ? Effect.die(new Error(`The server does not hold ${start}`)) : Deferred.succeed(waiting, undefined);
				}),
			letsItsCodeGo: () =>
				Effect.suspend(() => {
					code.isHeld = false;
					return Deferred.succeed(code.held, undefined);
				}),
			loses: (name: string) => Effect.sync(() => answers.set(name, Effect.fail(new NotFound({ message: `There is no ${name}` })))),
			losesItsCode: () =>
				Effect.sync(() => {
					code.fails = "Failed to fetch dynamically imported module: http://localhost/late.js";
				}),
		},
	};
}

export type ShelfServer = ReturnType<typeof shelfServer>;
