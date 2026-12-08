import { Data } from "effect";
import { expect } from "vitest";
import { localTraces } from "#test/localTraces.ts";

localTraces.it("native error data with an absent message remains a recorded failure", [], function* ({ nativeFailure, open, read }) {
	const error = new Data.Error({ message: undefined, password: "hidden-data" });
	const recorder = yield* open();
	yield* recorder.reject(error);
	yield* recorder.close();
	const observed = yield* nativeFailure();
	const stored = yield* read();
	expect(observed).toBe(error);
	expect(stored.spans[0]?.data).toContain('"status":"failure"');
	expect(JSON.stringify(stored)).not.toContain("hidden-data");
});

localTraces.it("child spans use their parent RPC's redaction policy in the local store", [], function* ({ open, read }) {
	const recorder = yield* open();
	yield* recorder.nested();
	yield* recorder.close();
	const { spans } = yield* read();
	expect(spans.find((row) => row.name === "child")?.data).toContain('"rpcSecret":"<redacted>"');
	expect(JSON.stringify(spans)).not.toContain("hidden-child");
});

localTraces.it(
	"the installed tracer keeps the original failure while the local copy redacts its credential",
	[],
	function* ({ nativeFailure, open, read }) {
		const error = new Error("password=hidden-failure", { cause: new Error("privateField=hidden-cause") });
		const recorder = yield* open();
		yield* recorder.reject(error);
		yield* recorder.close();
		const observed = yield* nativeFailure();
		const stored = yield* read();
		expect(observed).toBe(error);
		expect(JSON.stringify(stored)).not.toContain("hidden-");
		expect(stored.spans[0]?.data).toContain("<redacted>");
	},
);

localTraces.it("closing the scope persists a real span and its correlated redacted log with configured indexes", [], function* ({ open, read }) {
	const recorder = yield* open();
	yield* recorder.record();
	expect((yield* read()).spans).toStrictEqual([]);
	yield* recorder.close();
	const { attributes, logs, spans } = yield* read();
	const span = spans.find((row) => row.name === "checkout");
	expect(span).toBeDefined();
	expect(logs).toStrictEqual([expect.objectContaining({ "span_id": span?.span_id, "trace_id": span?.trace_id })]);
	expect(logs[0]?.data).toContain("password=<redacted>");
	expect(span?.data).toContain('"password":"<redacted>"');
	expect(JSON.stringify({ attributes, logs, spans })).not.toContain("hidden-");
	expect(attributes).toStrictEqual([
		{ key: "orderId", value: "order-42" },
		{ key: "password", value: "<redacted>" },
	]);
});

localTraces.it("a recorder files its spans under a run id drawn from SecureRandom", [], function* ({ open, read }) {
	const recorder = yield* open();
	yield* recorder.record();
	yield* recorder.close();
	const { runs, spans } = yield* read();
	expect(runs).toStrictEqual([{ id: "30db7efd-387a-497c-940b-3a28b7249f7e" }]);
	expect(new Set(spans.map((row) => row.run_id))).toStrictEqual(new Set(["30db7efd-387a-497c-940b-3a28b7249f7e"]));
});

localTraces.it("the development configuration records locally without a collector", [], function* ({ open, read }) {
	const recorder = yield* open(true);
	yield* recorder.record();
	yield* recorder.close();
	expect((yield* read()).spans.map((row) => row.name)).toStrictEqual(["effect.log", "checkout"]);
});

for (const mode of ["production", "staging", "test"]) {
	localTraces.it(`NODE_ENV=${mode} without an endpoint creates no local store`, [], function* ({ open, storeExists }) {
		const recorder = yield* open(true, mode);
		yield* recorder.record();
		yield* recorder.close();
		expect(yield* storeExists()).toBe(false);
	});
}

localTraces.it("the timer persists a batch before scope close", [], function* ({ open, read, secondPasses }) {
	const recorder = yield* open();
	yield* recorder.record();
	yield* secondPasses();
	expect((yield* read()).spans.map((row) => row.name)).toStrictEqual(["effect.log", "checkout"]);
});

localTraces.it("closing a sixth run drops spans, correlated logs and indexes beyond the five-run retention limit", [], function* ({ open, read }) {
	for (const name of ["first", "second", "third", "fourth", "fifth", "sixth"]) {
		const recorder = yield* open();
		yield* recorder.record(name);
		yield* recorder.close();
	}
	const { attributes, logs, runs, spans } = yield* read();
	expect(spans.map((row) => row.name)).toStrictEqual(["second", "third", "fourth", "fifth", "sixth"].flatMap((name) => ["effect.log", name]));
	expect(runs.map((row) => row.id)).toStrictEqual([...new Set(spans.map((row) => row.run_id))]);
	expect(logs.map((row) => row.span_id)).toStrictEqual(spans.filter((row) => row.name !== "effect.log").map((row) => row.span_id));
	expect(attributes).toStrictEqual([
		...Array.from({ length: 5 }, () => ({ key: "orderId", value: "order-42" })),
		...Array.from({ length: 5 }, () => ({ key: "password", value: "<redacted>" })),
	]);
});

localTraces.it("retention leaves an active recorder able to flush until its scope closes", [], function* ({ open, read, secondPasses }) {
	const active = yield* open();
	for (const name of ["first", "second", "third", "fourth", "fifth", "sixth"]) {
		const recorder = yield* open();
		yield* recorder.record(name);
		yield* recorder.close();
	}
	yield* active.record("active");
	yield* secondPasses();
	expect((yield* read()).spans.map((row) => row.name)).toStrictEqual(
		["second", "third", "fourth", "fifth", "sixth", "active"].flatMap((name) => ["effect.log", name]),
	);
	yield* active.close();
	expect((yield* read()).spans.map((row) => row.name)).toStrictEqual(
		["third", "fourth", "fifth", "sixth", "active"].flatMap((name) => ["effect.log", name]),
	);
});

localTraces.it("local recording preserves the application's installed native tracer", [], function* ({ nativeSpanNames, open }) {
	const recorder = yield* open();
	yield* recorder.record();
	yield* recorder.close();
	expect(yield* nativeSpanNames()).toStrictEqual(["checkout", "effect.log"]);
});

localTraces.it("two scoped recorders share a store and flush their own batches", [], function* ({ open, read }) {
	const server = yield* open();
	const worker = yield* open();
	yield* server.record("server");
	yield* worker.record("worker");
	yield* server.close();
	yield* worker.close();
	expect((yield* read()).spans.map((row) => row.name)).toStrictEqual(["effect.log", "server", "effect.log", "worker"]);
});

localTraces.it(
	"retention finds a deleted span's indexed attributes through an index instead of scanning every stored attribute",
	[],
	function* ({ open, pruneLookupPlan }) {
		const recorder = yield* open();
		yield* recorder.close();

		expect(yield* pruneLookupPlan()).toStrictEqual([expect.stringMatching(/^SEARCH span_attributes USING (?:COVERING )?INDEX /u)]);
	},
);
