import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter } from "effect/http";
import type { ClientAddressOptions } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { routeRequestLogging } from "#routeRequestLogging.ts";

export function hostApplicationRoutes<TError, TRequirements>(
	routes: Layer.Layer<never, TError, TRequirements> | undefined,
	bodySize: number,
	client: ClientAddressOptions,
) {
	return (routes ?? Layer.empty).pipe(
		Layer.provide(
			HttpRouter.middleware((effect) =>
				effect.pipe(
					Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(bodySize)),
					Effect.provideService(HostClientAddress, client),
				),
			).layer,
		),
		Layer.provide(routeRequestLogging.layer),
	);
}
