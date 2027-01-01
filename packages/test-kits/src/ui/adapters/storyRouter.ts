import { Context, Effect, Layer } from "effect";
import { type Route, Router } from "effect/ui";
import { BrowserRouter } from "effect/ui/html";

export interface StoryHistory {
	readonly go: (steps: number) => void;
	readonly location: { readonly href: string; readonly pathname: string };
	readonly push: (address: string) => Effect.Effect<void>;
}

interface Opened {
	readonly announced: () => string | undefined;
	readonly history: StoryHistory;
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

const inAddressBar = Effect.fnUntraced(function* (routes: Route.AnyUnion, path: string) {
	window.history.replaceState(null, "", path);
	const services = yield* Layer.build(BrowserRouter.layer({ routes }));
	const router = Context.get(services, Router.Router);
	const history: StoryHistory = {
		go: (steps) => window.history.go(steps),
		// The address bar follows quick changes only after a pause on Effect's clock, which stands still in a story.
		get location() {
			const { hash, url } = router.location();
			const { pathname, search } = new URL(url, window.location.href);
			return { href: `${pathname}${search}${hash === "" ? "" : `#${hash.replace(/^#/u, "")}`}`, pathname };
		},
		push: router.navigate,
	};
	return { announced: () => document.querySelector("body > [aria-live][aria-atomic]")?.textContent, history, services };
});

const beside = Effect.fnUntraced(function* (routes: Route.AnyUnion, path: string, container: HTMLElement) {
	const memory = Router.memoryHistory(path);
	const services = yield* Layer.build(Router.memory({ history: memory, routes }));
	const router = Context.get(services, Router.Router);
	container.addEventListener("click", (event) => {
		const link = event.target instanceof Element ? event.target.closest("a") : null;
		if (link !== null && !event.defaultPrevented) {
			event.preventDefault();
			event.stopPropagation();
			Effect.runFork(router.navigate(link.getAttribute("href") ?? "/"));
		}
	});
	const history: StoryHistory = {
		go: memory.go,
		get location() {
			const { url } = memory.current();
			return { href: url, pathname: new URL(url, "http://app.example").pathname };
		},
		push: router.navigate,
	};
	return { announced: () => undefined, history, services };
});

// A document has one address, so of several pages that a story has open the first one has it, and a page beside it keeps its own.
export const storyRouter = Effect.fnUntraced(function* (routes: Route.AnyUnion, path: string, container: HTMLElement) {
	const opened: Opened = (yield* takesAddress) ? yield* inAddressBar(routes, path) : yield* beside(routes, path, container);
	return opened;
});
