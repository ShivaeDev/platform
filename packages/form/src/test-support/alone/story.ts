import { Deferred, Effect, Exit, Layer, Logger, Scheduler, Scope } from "effect";
import { HttpClientError, TransportError } from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { BrowserHost, HtmlHydrate, HtmlScheduler, HtmlServer } from "effect/ui/html";
import { vi } from "vitest";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Library, shelf } from "#test/alone/shelf.ts";
import { pageDrafts } from "#ui/alone/draftsOf.ts";

const unreachable = new HttpClientError({ reason: new TransportError({ request: HttpClientRequest.post("/books") }) });

interface Books {
	readonly answers: Deferred.Deferred<void>;
	fails: Effect.Effect<never, unknown> | undefined;
	rooms: Effect.Effect<readonly string[], unknown>;
}
interface Page {
	drawn: Effect.Success<ReturnType<typeof HtmlServer.renderToHtml>> | undefined;
	scope: Scope.Closeable;
}

// The browser of whoever reads, with a page of an app that has only the form.
const kit = storyKit({
	after: { opening: ({ opens }) => opens },
	*create() {
		globalThis.localStorage.clear();
		const added: { readonly id: string; readonly title: string }[] = [];
		const logged: string[] = [];
		const asked = vi.spyOn(globalThis, "fetch");
		yield* Effect.addFinalizer(() => Effect.sync(() => asked.mockRestore()));
		const scheduler = HtmlScheduler.make();
		const painted = Effect.promise(() => Effect.runPromise(Effect.yieldNowWith(1), { scheduler }));
		// Text comes back once the device was swept, which takes longer in a browser that can keep files.
		const rest = Effect.andThen(painted, Effect.andThen(pageDrafts.queue.withPermit(Effect.void), painted));
		const library: Books = { answers: yield* Deferred.make<void>(), fails: undefined, rooms: Effect.succeed(["Attic"]) };
		const rooms = Atom.make(Effect.suspend(() => library.rooms));
		const App = shelf(Layer.succeed(Library, { add: (book) => library.fails ?? Effect.sync(() => void added.push(book)) }), rooms);
		const around = Layer.mergeAll(
			Logger.layer([Logger.make(({ cause, message }) => logged.push(`${String(message)} ${String(cause)}`))]),
			Layer.succeed(Scheduler.Scheduler, scheduler),
			AtomRegistry.layer,
		);
		const parent = yield* Effect.scope;
		const page: Page = { drawn: undefined, scope: yield* Scope.fork(parent) };
		function draws() {
			return Effect.provide(HtmlServer.renderToHtml(App, {}), around);
		}
		const opens = Effect.gen(function* () {
			yield* Scope.close(page.scope, Exit.void);
			page.scope = yield* Scope.fork(parent);
			const root = document.body.appendChild(document.createElement("div"));
			yield* Scope.addFinalizer(
				page.scope,
				Effect.sync(() => root.remove()),
			);
			root.innerHTML = page.drawn?.html ?? "";
			const mounted = page.drawn === undefined ? BrowserHost.mount(App, {}, root) : HtmlHydrate.hydrate(App, {}, root, page.drawn.state);
			yield* Layer.buildWithScope(Layer.provide(mounted, around), page.scope);
			yield* rest;
		});
		const drawsOnce = Effect.map(draws(), (drawn) => {
			page.drawn = drawn;
		});
		return { added, asked, draws: drawsOnce, library, logged, opens, rest };
	},
	inspect: () => pageState(document.body),
	name: "app with only the form",
	stages: ["server", "opening"],
	verbs: ({ added, asked, library, logged, opens, rest }, { tell }) => {
		const screen = screenDriver({ pending: () => false, root: () => document.body, tell });
		const settle = Effect.andThen(rest, screen.settle());
		return {
			...screen,
			added: () => added,
			asksPlatform: () => asked.mock.calls.map(([address]) => String(address)),
			chooses: (label: string) => Effect.andThen(screen.click({ label }), settle),
			connects: () =>
				Effect.sync(() => {
					library.rooms = Effect.succeed(["Attic"]);
					library.fails = undefined;
				}),
			findsNoLibrary: () => Effect.andThen(Deferred.succeed(library.answers, undefined), settle),
			logged: () => logged,
			opens: () => Effect.andThen(opens, settle),
			presses: (name: string) => Effect.andThen(screen.click({ name, role: "button" }), settle),
			stored: () => Object.values(globalThis.localStorage).join(),
			types: (title: string) => Effect.andThen(screen.enter({ label: "Title" }, title), settle),
		};
	},
});

export const alone = { it: kit.it };
export const drawnByServer = kit.trait("server", "a server has drawn the page once for everybody", ({ draws }) => draws);
export const breaks = kit.trait("server", "the library breaks on every book", ({ library }) => {
	library.fails = Effect.die(new Error("no shelf"));
});
export const offline = kit.trait("server", "the library cannot be reached, which takes a while to show", ({ library }) => {
	library.fails = Effect.andThen(Deferred.await(library.answers), Effect.fail(unreachable));
});
export const roomsUnknown = kit.trait("server", "the rooms cannot be read", ({ library }) => {
	library.rooms = Effect.fail(unreachable);
});
