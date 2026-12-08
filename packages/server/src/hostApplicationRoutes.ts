import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter } from "effect/http";
import type { ClientAddressOptions } from "@shivaedev/identity/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/identity/server/HostClientAddress.ts";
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
