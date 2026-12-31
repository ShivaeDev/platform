import { Context, Effect, Exit, Layer, Scope } from "effect";
import { KeyValueStore } from "effect/persistence";
import { AtomRegistry } from "effect/reactivity";
import { Router } from "effect/ui";
import { BrowserHost } from "effect/ui/html";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DanaPage, linesAtom, Place } from "#test/home/DanaPage.ts";
import { restless } from "#test/home/restless.ts";
import { slowServer } from "#test/home/slowServer.ts";
import { personVerbs } from "#test/personVerbs.ts";

// A phone at home: one app, its server and what the app keeps for the person who is signed in.
export const homeStory = storyKit({
	*create() {
		const outside = yield* Scope.Scope;
		const server = yield* slowServer;
		const kept = yield* Layer.build(KeyValueStore.layerMemory);
		const open = Effect.gen(function* () {
			const root = document.body.appendChild(document.createElement("div"));
			const scope = yield* Scope.fork(outside);
			const services = yield* Layer.buildWithScope(Layer.merge(AtomRegistry.layer, Router.memory({ routes: Place })), scope);
			const registry = Context.get(services, AtomRegistry.AtomRegistry);
			registry.set(linesAtom, [...server.lines]);
			const App = Layer.provide(BrowserHost.mount(DanaPage, {}, root), [server.layer, Layer.succeedContext(Context.merge(services, kept))]);
			yield* Layer.buildWithScope(App, scope);
			yield* painted;
			return { registry, root, router: Context.get(services, Router.Router), scope };
		});
		return { kept: Context.get(kept, KeyValueStore.KeyValueStore), open, page: { now: yield* open }, server };
	},
	inspect: ({ page }) => pageState(page.now.root),
	name: "phone at home",
	stages: [],
	verbs: ({ kept, open, page, server }, { tell }) => {
		const { screen, ...person } = personVerbs(() => page.now.root, tell);
		const reopens = Effect.gen(function* () {
			yield* Scope.close(page.now.scope, Exit.void);
			page.now.root.remove();
			page.now = yield* open;
		});
		const shows = Effect.suspend(() => {
			page.now.registry.set(linesAtom, [...server.lines]);
			return painted;
		});
		const verbs = {
			...person,
			...server.verbs,
			// The server's own push, such as the live query of a contract.
			arrives: () => shows,
			fields: () => [...page.now.root.querySelectorAll("textarea")].map(({ value }) => value),
			goesBack: () => Effect.andThen(page.now.router.back, painted),
			goesTo: (place: "Ben" | "Dana" | "Lines") => Effect.andThen(page.now.router.push(Place[place]()), painted),
			reloads: () => reopens,
			sends: () => person.presses("Send"),
			signsOutAndIn: () => Effect.andThen(Effect.orDie(kept.clear), reopens),
			stored: () => Effect.orDie(kept.size),
			text: screen.text,
			writes: (from: "Ben" | "Dana", text: string) =>
				Effect.suspend(() => {
					server.lines.push({ from, id: `${from} ${server.lines.length}`, text, to: from });
					return shows;
				}),
		};
		return { ...verbs, isRestless: (steps: number) => restless(verbs, steps) };
	},
});
