import { Context, Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { BrowserRouter } from "effect/ui/html";
import type { Drawn } from "#test/notes/drawing.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

interface Opened {
	readonly announced: () => string | undefined;
	readonly history: Drawn["history"];
	readonly services: Context.Context<Router.Services>;
}

const address = { taken: false };

const takesAddress = Effect.acquireRelease(
	Effect.sync(() => {
		const free = !address.taken;
		address.taken = true;
		return free;
	}),
	(free) =>
		Effect.sync(() => {
			address.taken = !free;
		}),
);

const inAddressBar = Effect.fnUntraced(function* (path: string) {
	window.history.replaceState(null, "", path);
	const services = yield* Layer.build(BrowserRouter.layer({ routes: NotesRoute }));
	const history: Drawn["history"] = {
		go: (steps) => window.history.go(steps),
		get location() {
			const { hash, pathname, search } = window.location;
			return { href: `${pathname}${search}${hash}`, pathname };
		},
	};
	return { announced: () => document.querySelector("body > [aria-live][aria-atomic]")?.textContent, history, services };
});

const beside = Effect.fnUntraced(function* (path: string, container: HTMLElement) {
	const memory = Router.memoryHistory(path);
	const services = yield* Layer.build(Router.memory({ history: memory, routes: NotesRoute }));
	const router = Context.get(services, Router.Router);
	container.addEventListener("click", (event) => {
		const link = event.target instanceof Element ? event.target.closest("a") : null;
		if (link !== null && !event.defaultPrevented) {
			event.preventDefault();
			event.stopPropagation();
			Effect.runFork(router.navigate(link.getAttribute("href") ?? "/"));
		}
	});
	const history: Drawn["history"] = {
		go: memory.go,
		get location() {
			const { url } = memory.current();
			return { href: url, pathname: new URL(url, "http://notes.example").pathname };
		},
	};
	return { announced: () => undefined, history, services };
});

// A document has one address, so of several pages that a story has open the first one has it, and a page beside it keeps its own.
export const openRouter = Effect.fnUntraced(function* (path: string, container: HTMLElement) {
	const opened: Opened = (yield* takesAddress) ? yield* inAddressBar(path) : yield* beside(path, container);
	return opened;
});
