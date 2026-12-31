import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { VISITOR_ADDRESS } from "#test/app-host/calls.ts";
import { collector, host } from "#test/app-host/story.ts";

host.it(
	"a request whose handler logs, traces and dies with its path, and one that no route matches, say what was asked for and never which id",
	[collector()],
	function* ({ leaks, requests, saidIn, spans, stops }) {
		yield* requests("/orders/12345/broken");
		yield* requests("/orders/12345/items");
		yield* requests("/people/alice/orders/12345");
		yield* requests("/accounts/alice@example.com/items", { method: "POST" });
		yield* stops();

		yield* outcomes([
			["child span", () => spans("serve order"), [{ attributes: { "app.address": "/orders/:order/broken" } }]],
			["a span named after its path", () => spans("load /orders/:order/items"), [{ kind: "internal" }]],
			["unmatched path", () => saidIn("/accounts/:id/items"), ["trace"]],
			["log", () => saidIn("Serving /orders/:order/broken failed"), ["log", "trace"]],
			["failure", () => saidIn("Cannot serve GET http://app.example/orders/:"), ["log", "report", "trace"]],
			["ids", () => leaks("12345", "alice@example.com", "people/alice"), []],
		]);
	},
);

host.it(
	"a server span keeps a visitor's own client address out of its export, and the span itself still arrives",
	[collector()],
	function* ({ calls, leaks, spans, stops }) {
		yield* calls(({ handOver }) => handOver({ order: "12345" }));
		yield* stops();

		yield* outcomes([
			["span", () => spans("visitor request"), [{ kind: "server" }]],
			["visitor's address", () => leaks(VISITOR_ADDRESS), []],
		]);
	},
);

host.it(
	"a stranger's request for an address that no URL parser reads gets an answer instead of hanging, and is traced",
	[collector()],
	function* ({ requests, spans, stops }) {
		const { status } = yield* requests("http://%zz/x");
		yield* stops();

		yield* outcomes([
			["answer", status, expect.any(Number)],
			["spans", () => spans("GET"), [{ kind: "server" }]],
		]);
	},
);
