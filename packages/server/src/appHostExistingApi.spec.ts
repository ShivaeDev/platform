import { expect } from "vitest";
import { collector } from "#test/app-host/collector.ts";
import { existingApi } from "#test/app-host/existingApi.ts";
import { host } from "#test/app-host/story.ts";

host.it("health without PostgreSQL stays unavailable without native RPC", [existingApi], function* ({ health }) {
	expect(yield* health()).toMatchObject({ cacheControl: "no-store", contentType: "application/problem+json", status: 503 });
});

host.it(
	"the existing API exports the HTTP route span and continues traceparent",
	[existingApi, collector({ env: { "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json" } })],
	function* ({ request, close, serverSpan }) {
		const traceId = "0123456789abcdef0123456789abcdef";
		const parentSpanId = "0123456789abcdef";

		yield* request("/rpc", { body: "hello", headers: { traceparent: `00-${traceId}-${parentSpanId}-01` }, method: "POST" });

		yield* close();

		expect(yield* serverSpan("POST /rpc")).toMatchObject({ attributes: { "http.route": "/rpc" }, parentSpanId, traceId });
	},
);
