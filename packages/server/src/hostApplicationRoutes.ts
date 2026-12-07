import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter } from "effect/http";
import { HostTrustedProxy } from "#HostTrustedProxy.ts";
import { routeRequestLogging } from "#routeRequestLogging.ts";

export function hostApplicationRoutes<TError, TRequirements>(
	routes: Layer.Layer<never, TError, TRequirements> | undefined,
	bodySize: number,
	trustedProxy: string | undefined,
) {
	return (routes ?? Layer.empty).pipe(
		Layer.provide(
			HttpRouter.middleware((effect) =>
				effect.pipe(
					Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(bodySize)),
					Effect.provideService(HostTrustedProxy, trustedProxy),
				),
			).layer,
		),
		Layer.provide(routeRequestLogging.layer),
	);
}
