import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { browserErrors } from "#test/app-host/diagnostics.ts";
import { handsOverSpans, VISITOR_ADDRESS } from "#test/app-host/handsOverSpans.ts";
import { assets } from "#test/app-host/options.ts";
import { orderRoutes } from "#test/app-host/orderRoutes.ts";
import { host } from "#test/app-host/story.ts";

const ORDERS = Array.from({ length: 12 }, (_, index) => `x${index + 10}q`);
const TRACEPARENT = "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01";

host.it(
	"a page, and a request no route matches, are traced by their path with each id masked, so the spans still say what was asked for",
	[collector(), assets],
	function* ({ close, exportMentions, request }) {
		yield* request("/orders/12345/items", { headers: { accept: "text/html" } });
		yield* request("/accounts/alice@example.com/items", { method: "POST" });

		yield* close();

		yield* outcomes([
			["masked addresses", () => exportMentions("/orders/:id/items", "/accounts/:id/items"), ["/orders/:id/items", "/accounts/:id/items"]],
			["leaked ids", () => exportMentions("12345", "alice@example.com"), []],
		]);
	},
);

host.it(
	"a request whose handler logs, opens a child span and dies with its path exports no raw id anywhere, even one span per export",
	[collector({ env: { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1" } }), orderRoutes],
	function* ({ close, exportMentions, logMentions, reportMentions, request, spanAttributes }) {
		yield* request("/orders/12345/broken");

		yield* close();

		yield* outcomes([
			["child span", () => spanAttributes("serve order"), [{ "app.address": "/orders/:order/broken" }]],
			[
				"exported log and failure",
				() => exportMentions("Serving /orders/:order/broken failed", "Cannot serve GET http://app.example/orders/:"),
				["Serving /orders/:order/broken failed", "Cannot serve GET http://app.example/orders/:"],
			],
			["reported failure", () => reportMentions("Cannot serve GET http://app.example/orders/:"), ["Cannot serve GET http://app.example/orders/:"]],
			["exported ids", () => exportMentions("12345"), []],
			["reported ids", () => reportMentions("12345"), []],
			["logged ids", () => logMentions("12345"), []],
		]);
	},
);

host.it(
	"requests that share one trace id and paths that start alike, such as /orders/1 and /orders/12, each export their own path masked",
	[collector(), orderRoutes],
	function* ({ close, exportMentions, request, spanAttributes }) {
		yield* request("/orders/1", { headers: { traceparent: TRACEPARENT } });
		yield* request("/orders/12", { headers: { traceparent: TRACEPARENT } });

		yield* close();

		yield* outcomes([
			["masked child spans", () => spanAttributes("load items"), [{ "app.address": "/orders/:order" }, { "app.address": "/orders/:order" }]],
			["half-masked paths", () => exportMentions(":order2", ":id2"), []],
			["exported paths", () => exportMentions("/orders/1", "/orders/12"), []],
		]);
	},
);

host.it(
	"failing requests that share one trace id each export, report and log their own path masked",
	[collector(), orderRoutes],
	function* ({ close, exportMentions, logMentions, reportMentions, request }) {
		for (const order of ORDERS) {
			yield* request(`/orders/${order}/broken`, { headers: { traceparent: TRACEPARENT } });
		}

		yield* close();

		yield* outcomes([
			["exported failures", () => exportMentions("Cannot serve GET http://app.example/orders/:"), ["Cannot serve GET http://app.example/orders/:"]],
			["exported ids", () => exportMentions(...ORDERS), []],
			["reported ids", () => reportMentions(...ORDERS), []],
			["logged ids", () => logMentions(...ORDERS), []],
		]);
	},
);

host.it(
	"a span a handler names after its path exports under the masked path",
	[collector(), orderRoutes],
	function* ({ close, exportedSpanNames, exportMentions, request }) {
		yield* request("/orders/12345/items");

		yield* close();

		yield* outcomes([
			[
				"span names",
				() => Effect.map(exportedSpanNames(), (names) => names.filter((name) => name.startsWith("load /"))),
				["load /orders/:order/items"],
			],
			["exported ids", () => exportMentions("12345"), []],
		]);
	},
);

for (const target of ["http://%zz/x", "http://[x/"]) {
	host.it(
		`a request target no URL parser reads, ${target}, is still answered and its spans export`,
		[collector(), orderRoutes],
		function* ({ close, exportedSpanNames, rawTargetRequest }) {
			const status = yield* rawTargetRequest(target);

			yield* close();

			yield* outcomes([
				["answered", () => Effect.succeed(status.startsWith("HTTP/1.1 ")), true],
				["server span", () => Effect.map(exportedSpanNames(), (names) => names.includes("GET")), true],
			]);
		},
	);
}

host.it(
	"a browser error report names the page it happened on with each id masked, in its exported report and its log",
	[collector(), browserErrors({ log: true })],
	function* ({ close, exportMentions, logMentions, reportBrowserError }) {
		yield* reportBrowserError("Cannot open the order");

		yield* close();

		yield* outcomes([
			["exported page", () => exportMentions("/orders/:id/items"), ["/orders/:id/items"]],
			["logged page", () => logMentions("/orders/:id/items"), ["/orders/:id/items"]],
			["leaked ids", () => exportMentions("12345"), []],
			["logged ids", () => logMentions("12345"), []],
		]);
	},
);

host.it(
	"a server span keeps a visitor's own client address out of its export, and the span itself still arrives",
	[collector(), handsOverSpans],
	function* ({ callRpc, close, exportMentions }) {
		yield* callRpc("handOver", { order: "12345" });

		yield* close();

		yield* outcomes([
			["exported spans", () => exportMentions("handOver", "visitor request"), ["handOver", "visitor request"]],
			["visitor address", () => exportMentions(VISITOR_ADDRESS), []],
		]);
	},
);
