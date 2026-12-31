import { Cause, Effect, ErrorReporter, type Latch, Layer, Stream } from "effect";
import { FetchHttpClient, HttpClient, HttpEffect, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
// Nothing listens here, and the trace of a request that fails names its address as well.
export const PICTURES = "http://127.0.0.1:1";

function at(field: string) {
	return `${field} at https://example.test/${field}?code=hidden-${field}`;
}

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

const everySpanPart = Effect.gen(function* () {
	yield* Effect.annotateCurrentSpan({ cookie: "hidden-cookie", detail: at("attribute") });
	const span = yield* Effect.currentSpan.pipe(Effect.orDie);
	span.event(at("event"), 0n, { cookie: "hidden-event-cookie", detail: at("event-attribute") });
	span.addLinks([
		{
			attributes: {
				cookie: "hidden-link-cookie",
				detail: at("link-attribute"),
				"url.full": ["https://example.test/orders/hidden-1/items"],
				"url.path": "/orders/hidden-1/items",
			},
			span,
		},
	]);
	return yield* Effect.die(new Error(at("status")));
}).pipe(Effect.withSpan(at("span")));

const DATABASE = {
	"db.connection_string": "postgres://hidden-user:hidden-password@localhost/app?sslpassword=hidden-query",
	"db.user": "hidden-database-user",
	"db.user.name": "hidden-database-user-name",
	detail: "connect postgres://hidden-user:hidden-password@localhost/app?custom=hidden-query#hidden-fragment",
	"url.query": ["code=hidden-code", "state=hidden-state"],
	visible: "public diagnostic",
};

export const routes = Layer.mergeAll(
	HttpRouter.add("GET", "/orders/:order", items),
	HttpRouter.add("GET", "/orders/:order/items", items),
	HttpRouter.add("GET", "/orders/:order/broken", broken),
	HttpRouter.add("GET", "/diagnostics", everySpanPart),
	HttpRouter.add("GET", "/people/:person/orders/:order", items),
	HttpRouter.add(
		"GET",
		"/reported",
		Effect.gen(function* () {
			yield* Effect.logError("server diagnostic token=hidden-log-token", Cause.die(new Error("logged failure password=hidden-cause-password"))).pipe(
				Effect.annotateLogs({ password: "hidden-log-password" }),
			);
			yield* ErrorReporter.report(Cause.die(new Error("server failure password=hidden-report-password")));
			return HttpServerResponse.empty();
		}),
	),
	HttpRouter.add(
		"GET",
		"/database",
		Effect.gen(function* () {
			yield* Effect.logInfo("database diagnostics").pipe(Effect.annotateLogs(DATABASE));
			yield* ErrorReporter.report(Cause.fail(DATABASE));
			yield* Effect.annotateCurrentSpan(DATABASE);
			return HttpServerResponse.text("recorded");
		}).pipe(Effect.withSpan("database diagnostics")),
	),
	HttpRouter.add(
		"GET",
		"/api/auth/callback/github",
		Effect.gen(function* () {
			const { headers } = yield* HttpServerRequest.HttpServerRequest;
			yield* Effect.annotateCurrentSpan({ "http.request.header.referer": headers.referer });
			yield* Effect.ignore(HttpClient.get(`${PICTURES}/x?sig=hidden-picture-signature`));
			return HttpServerResponse.text("ok");
		}).pipe(Effect.provide(FetchHttpClient.layer)),
	),
	HttpRouter.add(
		"*",
		"/items/:id",
		Effect.succeed(HttpServerResponse.text("private-body")).pipe(
			HttpEffect.withPreResponseHandler((_request, response) =>
				Effect.succeed(HttpServerResponse.setStatus(response, HttpStatus.fromLiteral("Created"))),
			),
		),
	),
	HttpRouter.add("POST", "/refused/:id", Effect.die(HttpServerResponse.empty({ status: HttpStatus.fromLiteral("Forbidden") }))),
	HttpRouter.add("POST", "/failed/:id", Effect.die(new Error("The ledger is out of balance, password=private-defect"))),
	HttpRouter.add(
		"GET",
		"/checkout",
		Effect.gen(function* () {
			yield* Effect.annotateCurrentSpan({ customerRef: "hidden-span", orderId: "order-42" });
			yield* Effect.logInfo("password=hidden-log").pipe(Effect.annotateLogs({ customerRef: "hidden-annotation" }));
			return HttpServerResponse.text("saved");
		}).pipe(Effect.withSpan("checkout")),
	),
);

export interface Gate {
	readonly opened: Latch.Latch;
	readonly reached: Latch.Latch;
}

export function heldRoutes({ opened, reached }: Gate) {
	const held = Effect.andThen(reached.open, opened.await);
	return Layer.merge(
		HttpRouter.add("GET", "/slow", Effect.as(held, HttpServerResponse.empty())),
		HttpRouter.add(
			"GET",
			"/download",
			HttpServerResponse.stream(
				Stream.make("first half, ").pipe(Stream.concat(Stream.fromEffect(Effect.as(held, "second half"))), Stream.encodeText),
			),
		),
	);
}
