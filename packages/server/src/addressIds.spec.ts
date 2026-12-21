import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { handsOverSpans, VISITOR_ADDRESS } from "#test/app-host/handsOverSpans.ts";
import { assets } from "#test/app-host/options.ts";
import { host } from "#test/app-host/story.ts";

for (const [exports, env] of [
	["in shared exports", {}],
	["one span per export", { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1" }],
] as const) {
	host.it(
		`a page, and a request no route matches, are traced ${exports} by their path with each id masked, so the spans still say what was asked for`,
		[collector({ env }), assets],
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
}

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
