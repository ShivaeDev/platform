import { Cause, Effect, ErrorReporter } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { host } from "#test/app-host/story.ts";

function diagnostic(field: string) {
	return `${field} at https://example.test/${field}?code=hidden-${field}`;
}

export const sensitiveDiagnostics = host.trait(
	"configured",
	"a failed route writes a cookie and a URL with a code into every part of its span and an address with an id on its link, and the service's resource attributes hold a token",
	(state) => {
		state.env.OTEL_RESOURCE_ATTRIBUTES = "service.name=resource-name,api.token=hidden-resource-token";
		state.routes = HttpRouter.add(
			"GET",
			"/diagnostics",
			Effect.gen(function* () {
				yield* Effect.annotateCurrentSpan({ cookie: "hidden-cookie", detail: diagnostic("attribute") });
				const span = yield* Effect.currentSpan.pipe(Effect.orDie);
				span.event(diagnostic("event"), 0n, { cookie: "hidden-event-cookie", detail: diagnostic("event-attribute") });
				span.addLinks([
					{
						attributes: {
							cookie: "hidden-link-cookie",
							detail: diagnostic("link-attribute"),
							"url.full": ["https://example.test/orders/hidden-1/items"],
							"url.path": "/orders/hidden-1/items",
						},
						span,
					},
				]);
				return yield* Effect.die(new Error(diagnostic("status")));
			}).pipe(Effect.withSpan(diagnostic("span"))),
		);
	},
);

export const reportedDiagnostics = host.trait("configured", "a route logs and reports an application failure", (state) => {
	state.routes = HttpRouter.add(
		"GET",
		"/reported",
		Effect.gen(function* () {
			yield* Effect.logError("server diagnostic token=hidden-log-token", Cause.die(new Error("logged failure password=hidden-cause-password"))).pipe(
				Effect.annotateLogs({ password: "hidden-log-password" }),
			);
			yield* ErrorReporter.report(Cause.die(new Error("server failure password=hidden-report-password")));
			return HttpServerResponse.empty();
		}),
	);
});
// Measured: the files of #3295.
// Measured: the files of #3295.
