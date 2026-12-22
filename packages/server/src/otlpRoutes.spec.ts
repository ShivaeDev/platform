import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { tracedRoutes } from "#test/app-host/diagnostics.ts";
import { rpcPath } from "#test/app-host/options.ts";
import { host, sessionPolicy } from "#test/app-host/story.ts";

const traceparent = { parentSpanId: "0123456789abcdef", traceId: "0123456789abcdef0123456789abcdef" };

host.it(
	"a server span is named by its route, a request without a route by its method alone, and an incoming traceparent is continued",
	[collector(), rpcPath("/api/rpc"), sessionPolicy, tracedRoutes],
	function* ({ close, ping, request, serverSpan, serverSpanNames }) {
		yield* ping();
		yield* request("/items/42?secret=value", { headers: { traceparent: `00-${traceparent.traceId}-${traceparent.parentSpanId}-01` } });
		yield* request("/unknown/42");

		yield* close();

		yield* outcomes([
			["server span names", () => serverSpanNames(), ["GET", "GET /items/:id", "POST /api/rpc"]],
			["routed span", () => serverSpan("GET /items/:id"), { attributes: { "http.route": "/items/:id" }, ...traceparent }],
			["unrouted span", () => serverSpan("GET"), { attributes: expect.not.objectContaining({ "http.route": expect.anything() }) }],
		]);
	},
);
