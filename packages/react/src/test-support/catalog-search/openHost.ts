import { Context, Deferred, Effect, Layer, Queue } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { Catalog, CatalogFailed, CatalogModule } from "#test/catalog-search/declarations.ts";

// A search the outside catalog holds until its timeout passes.
interface HeldSearch {
	readonly text: string;
	readonly timedOut: Deferred.Deferred<void>;
}

export const CATALOG_OUTAGE = "The catalog is not answering. Try again in a minute.";

export const openHost = Effect.gen(function* () {
	const searched = yield* Queue.unbounded<HeldSearch>();
	const catalog = Catalog.of({
		search: (text) =>
			Effect.gen(function* () {
				const timedOut = yield* Deferred.make<void>();
				yield* Queue.offer(searched, { text, timedOut });
				yield* Deferred.await(timedOut);
				return yield* new CatalogFailed({ operation: "search", reason: "TimeoutError" });
			}),
	});
	const reactivity = yield* Reactivity.make;
	const live = yield* Layer.build(liveServerLayer).pipe(Effect.provideService(Reactivity.Reactivity, reactivity));
	const services = yield* Layer.build(
		appHost({
			config: { port: 0 },
			group: CatalogModule,
			handlers: moduleHandlers(CatalogModule).pipe(
				Layer.provide([Layer.succeed(Catalog, catalog), Layer.succeed(BoundaryWording, { unavailable: CATALOG_OUTAGE })]),
			),
			policy: "loopback",
			services: Layer.merge(Layer.succeedContext(live), Layer.succeed(Reactivity.Reactivity, reactivity)),
		}),
	);
	const server = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP listener");
	}
	return { searched, url: `http://127.0.0.1:${server.address.port}/rpc` };
});
