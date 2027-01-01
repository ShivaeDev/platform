import { type Context, Effect, Exit, Layer, Scope } from "effect";
import type { Router } from "effect/ui";
import { browserErrors } from "@shivaedev/client/adapters/browserErrors.ts";
import { PageWatch } from "@shivaedev/client/ui/PageWatch.ts";
import type { SessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { storyRouter } from "#ui/adapters/storyRouter.ts";
import { everythingIsNear } from "#ui/everythingIsNear.ts";

interface MountedAppOptions extends Context.Service.Shape<typeof PageWatch> {
	readonly root?: HTMLElement;
}

let open = 0;
let opened = 0;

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
		Layer.build(Layer.merge(browserErrors, Layer.provide(app.mountIn(container, key), Layer.succeedContext(services)))),
		scope,
	).pipe(Effect.provideService(PageWatch, watch));
	return { announced, container, history, unmount: Scope.close(scope, Exit.void) };
});
