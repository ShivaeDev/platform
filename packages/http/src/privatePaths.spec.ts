import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { outsideJsonText, outsideReply, readApis } from "#test/http-client/readApis.ts";

readApis.it(
	"a client whose paths are private names only the outside host in its span, its request log and its failure, while another client's span keeps its path",
	[outsideReply({ error: "unavailable" }, 500)],
	function* ({ answer, outsideTraceContexts, readMentions, readOrder, recordedSpans }) {
		yield* readOrder("orders", "order-4711");
		expect(yield* answer()).toBe('orders: status 500 {"error":"unavailable"}');

		yield* readOrder("food", "shared-12");

		yield* outcomes([
			["private path in spans and logs", () => readMentions("order-4711"), []],
			["private span", () => recordedSpans(), expect.arrayContaining([expect.objectContaining({ "error.type": "status", "url.path": "/REDACTED" })])],
			["other client's path", () => readMentions("/orders/shared-12"), ["/orders/shared-12"]],
			["trace context sent outside", () => outsideTraceContexts(), ["traceparent", "traceparent"]],
		]);
	},
);

readApis.it(
	"a private client whose requests get the outside origin from the client itself still keeps the path out of its span and log",
	[outsideReply({ error: "unavailable" }, 500)],
	function* ({ answer, readMentions, readOrder, recordedSpans }) {
		yield* readOrder("relative-orders", "order-4711");

		yield* outcomes([
			["answer", () => answer(), 'relative-orders: status 500 {"error":"unavailable"}'],
			["private path in spans and logs", () => readMentions("order-4711"), []],
			["private span", () => recordedSpans(), expect.arrayContaining([expect.objectContaining({ "url.path": "/REDACTED" })])],
		]);
	},
);

readApis.it(
	"a private client's failure keeps its error body whole but without the order id, and the status number that contains the id stays a number",
	[outsideReply({ error: "the orders service closed order 42", status: 422 }, 422)],
	function* ({ answer, failureExcerpt, readMentions, readOrder, recordedSpans }) {
		yield* readOrder("orders", "42");

		yield* outcomes([
			["answer", () => answer(), 'orders: status 422 {"error":"the orders service closed order <redacted>","status":422}'],
			["failure excerpt", () => failureExcerpt(), '{"error":"the orders service closed order <redacted>","status":422}'],
			["private path in spans and logs", () => readMentions("/orders/42"), []],
			["span failure", () => recordedSpans(), expect.arrayContaining([expect.objectContaining({ "http.response.status_code": 422 })])],
		]);
	},
);

readApis.it(
	"a private client whose error body names the order by a UUID the body schema checks still fails with its typed failure, without the body",
	[outsideReply({ error: "closed", orderId: "6f1c2b9e-3d4a-4f5b-8c7d-1e2f3a4b5c6d" }, 409)],
	function* ({ answer, failureExcerpt, readOrder }) {
		yield* readOrder("orders", "6f1c2b9e-3d4a-4f5b-8c7d-1e2f3a4b5c6d");

		yield* outcomes([
			["answer", () => answer(), "orders: status 409"],
			["failure excerpt", () => failureExcerpt(), '{"error":"closed","orderId":"<redacted>"}'],
		]);
	},
);

readApis.it(
	"a private client whose error body repeats a numeric order id as a number still fails with its typed failure, without the id",
	[outsideReply({ error: "closed", order: 4711 }, 409)],
	function* ({ answer, failureExcerpt, readOrder }) {
		yield* readOrder("orders", "4711");

		yield* outcomes([
			["answer", () => answer(), "orders: status 409"],
			["failure excerpt", () => failureExcerpt(), '{"error":"closed","order":"<redacted>"}'],
		]);
	},
);

readApis.it(
	"a private client whose error body repeats a 19-digit order id as a number, which JSON rounds, still leaves the id out",
	[outsideJsonText('{"error":"closed","order":1234567890123456789}', 409)],
	function* ({ answer, failureExcerpt, readOrder }) {
		yield* readOrder("orders", "1234567890123456789");

		yield* outcomes([
			["answer", () => answer(), "orders: status 409"],
			["failure excerpt", () => failureExcerpt(), '{"error":"closed","order":"<redacted>"}'],
		]);
	},
);

for (const [tracing, spans, contexts] of [
	["TracerDisabledWhen", "no private span", ["none"]],
	["TracerEnabled off", "no private span", ["none"]],
	["DisablePropagation", "no private span", ["none"]],
	["TracerPropagationEnabled off", "a private span", ["none"]],
] as const) {
	readApis.it(
		`a private client follows Effect's client switch ${tracing}: it records ${spans} and sends no trace context`,
		[outsideReply({ name: "Oats" })],
		function* ({ outsideTraceContexts, readOrder, recordedSpans }) {
			yield* readOrder("orders", "order-4711", tracing);

			const privateSpans = Effect.map(recordedSpans(), (recorded) =>
				recorded.some((span) => span["url.path"] === "/REDACTED") ? "a private span" : "no private span",
			);
			yield* outcomes([
				["private spans", () => privateSpans, spans],
				["trace context sent outside", () => outsideTraceContexts(), contexts],
			]);
		},
	);
}
