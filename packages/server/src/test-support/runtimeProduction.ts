import process from "node:process";
import { Effect, Layer, Logger } from "effect";
import { HttpServer } from "effect/http";
import { makePlatformRuntime } from "#adapters/makePlatformRuntime.ts";
import { ping } from "#test/app-host/ping.ts";
import { emptyHost } from "#test/app-host/state.ts";
import { otlpHost } from "#test/otlpHost.ts";

const DEVELOPMENT_CACHE_KEY = "production-runtime-test";
// Both runtimes log nowhere, so hosts whose log recorders have already stopped serve them.
const [firstHost, secondHost] = Effect.runSync(Effect.scoped(Effect.all([emptyHost, emptyHost])));
const first = makePlatformRuntime(otlpHost(firstHost).pipe(Layer.provideMerge(Logger.layer([]))), { developmentCacheKey: DEVELOPMENT_CACHE_KEY });
const second = makePlatformRuntime(otlpHost(secondHost).pipe(Layer.provideMerge(Logger.layer([]))), { developmentCacheKey: DEVELOPMENT_CACHE_KEY });
try {
	for (const runtime of [first, second]) {
		const server = await runtime.runPromise(HttpServer.HttpServer);
		if ((await ping(`${HttpServer.formatAddress(server.address)}/rpc`)) !== "pong") {
			throw new Error("The production host did not answer RPC");
		}
	}
	process.stdout.write(first === second ? "shared" : "distinct");
} finally {
	await first.dispose();
	await second.dispose();
}
