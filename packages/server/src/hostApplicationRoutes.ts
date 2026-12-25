import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter } from "effect/http";
import { AppPage, appPage } from "#AppPage.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { routeRequestLogging } from "#routeRequestLogging.ts";

export function hostApplicationRoutes<TError, TRequirements>(
	routes: Layer.Layer<never, TError, TRequirements> | undefined,
	bodySize: number,
	assets: AssetOptions | undefined,
) {
	const given = HttpRouter.middleware(
		Effect.map(
			appPage(assets),
			(page) => (effect) =>
				effect.pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(bodySize)), Effect.provideService(AppPage, page)),
		),
	);
	return (routes ?? Layer.empty).pipe(Layer.provide(given.layer), Layer.provide(routeRequestLogging.layer));
}
