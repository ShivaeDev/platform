import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { handsOverSpans, VISITOR_ADDRESS } from "#test/app-host/handsOverSpans.ts";
import { orderRoutes } from "#test/app-host/orderRoutes.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a request whose handler logs, traces and dies with its path, and one that no route matches, say what was asked for and never which id",
	[collector({ env: { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1" } }), orderRoutes],
	function* ({ close, exportedSpanNames, exportMentions, logMentions, reportMentions, request, spanAttributes }) {
		const failure = "Cannot serve GET http://app.example/orders/:";
		const ids = ["12345", "alice@example.com"];

		yield* request("/orders/12345/broken");
		yield* request("/orders/12345/items");
		yield* request("/accounts/alice@example.com/items", { method: "POST" });
		yield* close();

		yield* outcomes([
			["child span", () => spanAttributes("serve order"), [{ "app.address": "/orders/:order/broken" }]],
			[
				"a span named after its path",
				() => Effect.map(exportedSpanNames(), (names) => names.filter((name) => name.startsWith("load /"))),
				["load /orders/:order/items"],
			],
			["unmatched path", () => exportMentions("/accounts/:id/items"), ["/accounts/:id/items"]],
			[
				"exported log and failure",
				() => exportMentions("Serving /orders/:order/broken failed", failure),
				["Serving /orders/:order/broken failed", failure],
			],
			["reported failure", () => reportMentions(failure), [failure]],
			["exported ids", () => exportMentions(...ids), []],
			["reported ids", () => reportMentions(...ids), []],
			["logged ids", () => logMentions(...ids), []],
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

host.it(
	"a stranger's request for an address that no URL parser reads gets an answer instead of hanging, and is traced",
	[collector(), orderRoutes],
	function* ({ close, exportedSpanNames, rawTargetRequest }) {
		const status = yield* rawTargetRequest("http://%zz/x");
		yield* close();

		yield* outcomes([
			["answer", () => Effect.succeed(status), expect.stringMatching(/^HTTP\/1\.1 \d{3}/u)],
			["spans", () => exportedSpanNames(), expect.arrayContaining(["GET"])],
		]);
	},
);
