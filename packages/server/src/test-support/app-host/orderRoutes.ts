import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { recordedReports } from "#test/app-host/recordedReports.ts";
import { host } from "#test/app-host/story.ts";
import { otlpHost } from "#test/otlpHost.ts";

// Each handler repeats the path it serves, in a log, a child span or a failure, as application code often does.
const items = Effect.gen(function* () {
	const { url } = yield* HttpServerRequest.HttpServerRequest;
	yield* Effect.logInfo(`Loading the items of ${url}`);
	yield* Effect.void.pipe(Effect.withSpan("load items", { attributes: { "app.address": url } }));
	yield* Effect.void.pipe(Effect.withSpan(`load ${url}`));
	return HttpServerResponse.text("items");
});
const broken = Effect.gen(function* () {
	const { method, url } = yield* HttpServerRequest.HttpServerRequest;
	yield* Effect.logWarning(`Serving ${url} failed`);
	yield* Effect.void.pipe(Effect.withSpan("serve order", { attributes: { "app.address": url } }));
	return yield* Effect.die(new Error(`Cannot serve ${method} http://app.example${url}`));
});

export const orderRoutes = host.trait(
	"configured",
	"order routes log, trace and fail with the path they serve, and error reports are recorded",
	(state) => {
		state.build = (current) => otlpHost(current).pipe(Layer.provide(recordedReports(current.reported)));
		state.routes = HttpRouter.addAll([
			HttpRouter.route("GET", "/orders/:order", items),
			HttpRouter.route("GET", "/orders/:order/items", items),
			HttpRouter.route("GET", "/orders/:order/broken", broken),
		]);
	},
);
