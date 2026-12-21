import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { outsideReply, readApis } from "#test/http-client/readApis.ts";

readApis.it(
	"a client whose paths are private names only the outside host in its span, its request log and its failure, while another client's span keeps its path",
	[outsideReply({ error: "unavailable" }, 500)],
	function* ({ answer, outsideTraceContexts, readMentions, readOrder, recordedSpans }) {
		yield* readOrder("orders", "order-4711");
		expect(yield* answer()).toBe("orders: status 500");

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
			["answer", () => answer(), "relative-orders: status 500"],
			["private path in spans and logs", () => readMentions("order-4711"), []],
			["private span", () => recordedSpans(), expect.arrayContaining([expect.objectContaining({ "url.path": "/REDACTED" })])],
		]);
	},
);

readApis.it(
	"a private client's failure and span keep neither the path nor its id when the outside API repeats them in its error body",
	[outsideReply({ error: "order order-4711 at /orders/order-4711 is closed" }, 422)],
	function* ({ answer, failureExcerpt, readMentions, readOrder, recordedSpans }) {
		yield* readOrder("orders", "order-4711");

		yield* outcomes([
			["answer", () => answer(), "orders: status 422"],
			["failure excerpt", () => failureExcerpt(), expect.not.stringContaining("4711")],
			["private path in spans and logs", () => readMentions("order-4711"), []],
			["span failure", () => recordedSpans(), expect.arrayContaining([expect.objectContaining({ "http.response.status_code": 422 })])],
		]);
	},
);

readApis.it(
	"a private client follows Effect's client tracing switch: with tracing disabled it records no span and sends no trace context",
	[outsideReply({ name: "Oats" })],
	function* ({ outsideTraceContexts, readOrder, recordedSpans }) {
		yield* readOrder("orders", "order-4711", "tracing disabled");

		yield* outcomes([
			["private spans", () => recordedSpans(), expect.not.arrayContaining([expect.objectContaining({ "url.path": "/REDACTED" })])],
			["trace context sent outside", () => outsideTraceContexts(), ["none"]],
		]);
	},
);
