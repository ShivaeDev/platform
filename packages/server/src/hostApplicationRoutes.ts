import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter } from "effect/http";
import { AppPage, appPage } from "#AppPage.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { routeRequestLogging } from "#routeRequestLogging.ts";

export function hostApplicationRoutes<A, E, R>(routes: Layer.Layer<A, E, R>, bodySize: number, assets: AssetOptions | undefined) {
	const given = HttpRouter.middleware(
		Effect.map(
			appPage(assets),
			(page) => (effect) =>
				effect.pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(bodySize)), Effect.provideService(AppPage, page)),
		),
	);
	return routes.pipe(Layer.provide(given.layer), Layer.provide(routeRequestLogging.layer));
}
