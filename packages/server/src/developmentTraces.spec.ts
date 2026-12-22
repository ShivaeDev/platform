import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { localTraceHost, nodeEnvironment } from "#test/localTraceHost.ts";
import { localTraces, runs } from "#test/localTraces.ts";

localTraceHost.it(
	"in development, a request's span, its log and its indexed attributes are in the store under node_modules, with secrets covered",
	[nodeEnvironment("development")],
	function* ({ close, request, storedTraces }) {
		yield* request("/checkout");
		yield* close();

		const { attributes, logs, spans } = yield* storedTraces();
		const checkout = spans.find((row) => row.name === "checkout");
		expect(checkout?.data).toContain("order-42");
		expect(logs).toContainEqual({
			data: expect.stringContaining("password=<redacted>"),
			"span_id": checkout?.span_id,
			"trace_id": checkout?.trace_id,
		});
		expect(attributes).toStrictEqual([
			{ key: "orderId", value: "order-42" },
			{ key: "privateField", value: "<redacted>" },
		]);
		expect(JSON.stringify({ attributes, logs, spans })).not.toContain("hidden-");
	},
);

localTraceHost.it(
	"in production, a request leaves no trace store behind",
	[nodeEnvironment("production")],
	function* ({ close, request, traceStore }) {
		expect(yield* request("/checkout")).toMatchObject({ body: "saved" });
		yield* close();

		expect(yield* traceStore()).toBe("none");
	},
);

localTraces.it(
	"the web and the worker process record into one store",
	[runs("web"), runs("worker")],
	function* ({ recordedSpans, records, secondPasses }) {
		yield* records("web", "checkout");
		yield* records("worker", "send receipt");

		yield* secondPasses();

		expect(yield* recordedSpans()).toStrictEqual(["checkout", "send receipt"]);
	},
);

localTraces.it(
	"a viewer that holds the store costs the web process its last spans and one warning, and the process still stops",
	[runs("web")],
	function* ({ loggedWarnings, recordedSpans, records, stopsWhileStoreIsHeld, viewerHoldsStore }) {
		yield* viewerHoldsStore();
		yield* records("web", "checkout");

		const shutdown = yield* stopsWhileStoreIsHeld("web");

		yield* outcomes([
			["shutdown", () => Effect.succeed(shutdown), "stopped"],
			[
				"warnings",
				() => loggedWarnings(),
				[expect.stringMatching(/another writer held \S+traces\.db for over a second, so 1 spans were not recorded/u)],
			],
			["recorded spans", () => recordedSpans(), []],
		]);
	},
);
