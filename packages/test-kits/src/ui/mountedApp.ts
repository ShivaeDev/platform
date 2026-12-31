import { Effect, Exit, Layer, Scope } from "effect";
import type { Router } from "effect/ui";
import { browserErrors } from "@shivaedev/client/adapters/browserErrors.ts";
import type { SessionApp, Watch } from "@shivaedev/client/ui/sessionApp.ts";
import { storyRouter } from "#ui/adapters/storyRouter.ts";

interface MountedAppOptions extends Watch {
	// The page that the server sent.
	readonly root?: HTMLElement;
}

// Opens an Effect UI app at an address, in the page of the story, until the story ends or closes it.
export const mountedApp = Effect.fnUntraced(function* (app: SessionApp<Router.Services>, path: string, { root, ...watch }: MountedAppOptions = {}) {
	const container = document.body.appendChild(root ?? document.createElement("div"));
	const scope = yield* Effect.acquireRelease(Scope.make(), (made) => Scope.close(made, Exit.void));
	yield* Scope.addFinalizer(
		scope,
		Effect.sync(() => container.remove()),
	);
	const { announced, history, services } = yield* Scope.provide(storyRouter(app.routes, path, container), scope);
	yield* Scope.provide(Layer.build(Layer.merge(browserErrors, Layer.provide(app.mountIn(container, watch), Layer.succeedContext(services)))), scope);
	return { announced, container, history, unmount: Scope.close(scope, Exit.void) };
});
