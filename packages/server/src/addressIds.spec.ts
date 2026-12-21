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
	"a handler's log and child span that repeat the path are exported masked even when each span leaves in its own export, before the request's own",
	[collector({ env: { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1" } }), orderRoutes],
	function* ({ close, exportMentions, logMentions, request, spanAttributes }) {
		yield* request("/orders/12345/items");

		yield* close();

		yield* outcomes([
			["child span exported before the request's own", () => spanAttributes("load items"), [{ "app.address": "/orders/:id/items" }]],
			["exported log", () => exportMentions("Loading the items of /orders/:order/items"), ["Loading the items of /orders/:order/items"]],
			["exported ids", () => exportMentions("12345"), []],
			["logged ids", () => logMentions("12345"), []],
		]);
	},
);

host.it(
	"a request failure whose reported error names the full address reaches the error reports, logs and exports with the path masked",
	[collector(), orderRoutes],
	function* ({ close, exportMentions, logMentions, reportMentions, request }) {
		yield* request("/orders/12345/broken");

		yield* close();

		yield* outcomes([
			["reported failure", () => reportMentions("Cannot serve GET http://app.example/orders/"), ["Cannot serve GET http://app.example/orders/"]],
			["reported ids", () => reportMentions("12345"), []],
			["logged ids", () => logMentions("12345"), []],
			["exported ids", () => exportMentions("12345"), []],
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
	"a client that sends many requests under one trace id still gets every exported address masked",
	[collector(), assets],
	function* ({ close, exportMentions, request }) {
		for (const order of ORDERS) {
			yield* request(`/orders/${order}/items`, { headers: { accept: "text/html", traceparent: TRACEPARENT } });
		}

		yield* close();

		yield* outcomes([
			["masked address", () => exportMentions("/orders/:id/items"), ["/orders/:id/items"]],
			["exported ids", () => exportMentions(...ORDERS), []],
		]);
	},
);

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
