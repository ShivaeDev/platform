import { Context, Effect, Layer, Stream } from "effect";
import { Router } from "effect/ui";

// The address that "back" leads to, which a browser does not tell. It is unknown for an entry from before the page was loaded again.
export class Behind extends Context.Service<Behind, { readonly address: () => string | undefined }>()("@shivaedev/client/Behind") {
	static readonly layer = Layer.effect(
		this,
		Effect.gen(function* () {
			const router = yield* Router.Router;
			const { index, route } = router.location();
			const visited = new Map([[index, router.routes.print(route)]]);
			yield* Effect.forkScoped(Stream.runForEach(router.changes, (now) => Effect.sync(() => visited.set(now.index, router.routes.print(now.route)))));
			return { address: () => visited.get(router.location().index - 1) };
		}),
	);
}
