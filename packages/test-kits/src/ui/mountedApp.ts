import { Effect, Exit, Layer, Scope } from "effect";
import type { Router } from "effect/ui";
import { browserErrors } from "@shivaedev/client/adapters/browserErrors.ts";
import type { SessionApp, Watch } from "@shivaedev/client/ui/sessionApp.ts";
import { storyRouter } from "#ui/adapters/storyRouter.ts";

interface MountedAppOptions extends Omit<Watch, "key"> {
	readonly root?: HTMLElement;
}

let open = 0;
let opened = 0;

// The window of a story lays nothing out, so its observer never tells. Without one, Effect UI takes everything as on the screen.
const everythingIsNear = Effect.acquireRelease(
	Effect.sync(() => {
		const { IntersectionObserver } = window;
		Object.assign(window, { IntersectionObserver: undefined });
		return IntersectionObserver;
	}),
	(IntersectionObserver) => Effect.sync(() => Object.assign(window, { IntersectionObserver })),
);

// Opens an Effect UI app at an address, in the page of the story, until the story ends or closes it.
export const mountedApp = Effect.fnUntraced(function* (app: SessionApp<Router.Services>, path: string, { root, ...watch }: MountedAppOptions = {}) {
	yield* everythingIsNear;
	const container = document.body.appendChild(root ?? document.createElement("div"));
	const key = open === 0 ? undefined : `window ${opened}`;
	open += 1;
	opened += 1;
	const scope = yield* Effect.acquireRelease(Scope.make(), (made) => Scope.close(made, Exit.void));
	yield* Scope.addFinalizer(
		scope,
		Effect.sync(() => {
			container.remove();
			open -= 1;
		}),
	);
	const { announced, history, services } = yield* Scope.provide(storyRouter(app.routes, path, container), scope);
	yield* Scope.provide(
		Layer.build(Layer.merge(browserErrors, Layer.provide(app.mountIn(container, { ...watch, key }), Layer.succeedContext(services)))),
		scope,
	);
	return { announced, container, history, unmount: Scope.close(scope, Exit.void) };
});
