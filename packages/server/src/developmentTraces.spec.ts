import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { host, runsIn } from "#test/app-host/story.ts";
import { localTraces, runs } from "#test/localTraces.ts";

host.it(
	"in development, a request's span and its log are in the store under node_modules, with secrets covered",
	[runsIn("development")],
	function* ({ requests, stops, storedTraces }) {
		yield* requests("/checkout");
		yield* stops();

		const stored = yield* storedTraces();
		expect(stored).toMatchObject({
			logs: expect.arrayContaining([expect.objectContaining({ data: expect.stringContaining("password=<redacted>") })]),
			spans: expect.arrayContaining([expect.objectContaining({ data: expect.stringContaining("order-42"), name: "checkout" })]),
		});
		expect(JSON.stringify(stored)).not.toContain("hidden-");
	},
);

host.it("in production, a request leaves no trace store behind", [runsIn("production")], function* ({ requests, stops, storedTraces }) {
	expect(yield* requests("/checkout")).toMatchObject({ body: "saved" });
	yield* stops();

	expect(yield* storedTraces()).toBe("none");
});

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
			["shutdown", shutdown, "stopped"],
			[
				"warnings",
				() => loggedWarnings(),
				[expect.stringMatching(/another writer held \S+traces\.db for over a second, so 1 spans were not recorded/u)],
			],
			["recorded spans", () => recordedSpans(), []],
		]);
	},
);
