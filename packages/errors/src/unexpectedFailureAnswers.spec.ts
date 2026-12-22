import { Effect, ErrorReporter } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { Conflict, InternalServerError, ServiceUnavailable } from "#taxonomy.ts";
import {
	boundaryEngine,
	declaresNoServiceUnavailable,
	declaresStorageBusy,
	missingElement,
	releaseFails,
	StorageBusy,
	worded,
	wordsOutages,
} from "#test/boundaryEngine.ts";

class SourceFault extends Error {
	override readonly [ErrorReporter.attributes] = { requestId: "request-1", token: "private-value" };
	override readonly [ErrorReporter.severity] = "Info";
}

boundaryEngine.it(
	"a declared rejection keeps its identity, an outage the operation declares itself too, and neither is logged",
	[],
	function* ({ answer, fault, loggedLines }) {
		const conflict = new Conflict({ field: "name", message: "Name is taken" });
		const maintenance = new ServiceUnavailable({ message: "Notes are read-only during maintenance" });

		yield* fault("failure", conflict);
		expect(yield* answer()).toBe(conflict);

		yield* fault("failure", maintenance);
		yield* outcomes([
			["the declared outage itself", () => Effect.map(answer(), (outage) => outage === maintenance), true],
			["log lines", () => loggedLines(), []],
		]);
	},
);

boundaryEngine.it(
	"a declared rejection alongside an interruption keeps its identity and cancellation without an unexpected report",
	[],
	function* ({ answer, cancelled, interruptedFailure, recordedReports }) {
		const conflict = new Conflict({ field: "name", message: "Name is taken" });

		yield* interruptedFailure(conflict);

		expect(yield* answer()).toBe(conflict);
		yield* outcomes([
			["cancellation", () => cancelled(), true],
			["unexpected reports", () => recordedReports(), []],
		]);
	},
);

boundaryEngine.it("a declared failure that states it is retryable keeps its identity", [declaresStorageBusy()], function* ({ answer, fault }) {
	const busy = new StorageBusy({ message: "Storage is busy" });

	yield* fault("failure", busy);

	expect(yield* answer()).toBe(busy);
});

boundaryEngine.it(
	"a retryable failure answers the internal rejection and is reported when the RPC does not declare ServiceUnavailable",
	[declaresNoServiceUnavailable()],
	function* ({ answer, fault, recordedReports }) {
		yield* fault("failure", new StorageBusy({ message: "Storage is busy" }));

		yield* outcomes([
			["answer", () => answer(), expect.any(InternalServerError)],
			["unexpected reports", () => recordedReports(), [{ failures: [expect.objectContaining({ message: "Storage is busy" })] }]],
		]);
	},
);

boundaryEngine.it(
	"without the host's redacting logger, an undeclared retryable failure answers ServiceUnavailable and its warning masks the password in its cause",
	[],
	function* ({ answer, fault, loggedLines }) {
		yield* fault("failure", new StorageBusy({ message: "Storage is busy for password=private-value" }));

		expect(yield* answer()).toBeInstanceOf(ServiceUnavailable);
		const lines = yield* loggedLines();
		expect(lines).toStrictEqual([expect.stringMatching(/Storage is busy for password=<redacted>[\s\S]*RPC infrastructure failure/u)]);
		expect(lines.join("\n")).not.toMatch(/private-value/u);
	},
);

for (const kind of ["failure", "defect"] as const) {
	boundaryEngine.it(
		`an unexpected ${kind} becomes an internal rejection, retains the original fault and keeps it off the wire`,
		[],
		function* ({ answer, fault, recordedReports, retainedFaults, wireAnswer }) {
			const original = new SourceFault("database password=private-value");

			yield* fault(kind, original);

			const rejection = yield* answer();
			const retained = yield* retainedFaults();
			const reports = yield* recordedReports();
			const wire = yield* wireAnswer();
			const reported = reports[0]?.[kind === "failure" ? "failures" : "defects"]?.[0];
			expect(rejection).toBeInstanceOf(InternalServerError);
			expect(retained[0]).toBe(original);
			expect(reported).toBeInstanceOf(Error);
			expect(reported).not.toBe(original);
			expect(reported).toHaveProperty("message", "database password=<redacted>");
			expect(reported).toHaveProperty("stack", expect.stringContaining("password=<redacted>"));
			expect(reported).toHaveProperty(ErrorReporter.attributes, { requestId: "request-1", token: "<redacted>" });
			expect(reported).toHaveProperty(ErrorReporter.severity, "Error");
			expect(wire).toStrictEqual({ _tag: "InternalServerError", message: "Something went wrong. Try again." });
		},
	);
}

boundaryEngine.it(
	"an unexpected failure without a message becomes an internal rejection and is reported",
	[],
	function* ({ answer, fault, recordedReports }) {
		yield* fault("failure", missingElement());

		yield* outcomes([
			["answer", () => answer(), expect.any(InternalServerError)],
			["unexpected reports", () => recordedReports(), [{ failures: [expect.objectContaining({ message: "", name: "NoSuchElementError" })] }]],
		]);
	},
);

boundaryEngine.it(
	"the application's wording for unexpected failures reaches the client with its credential redacted",
	[worded("Upstream failed with token=private-value")],
	function* ({ answer, fault }) {
		yield* fault("failure", "private failure");

		const rejection = yield* answer();
		expect(rejection).toBeInstanceOf(InternalServerError);
		expect(rejection).toHaveProperty("message", "Upstream failed with token=<redacted>");
	},
);

boundaryEngine.it(
	"an application's wording for outages reaches the client with its credential redacted, and an unexpected failure keeps the default wording",
	[wordsOutages("Notes are offline, password=private-value")],
	function* ({ fault, wireAnswer }) {
		yield* fault("failure", new StorageBusy({ message: "Storage is busy" }));
		const outage = yield* wireAnswer();
		yield* fault("defect", new SourceFault("database password=private-value"));

		yield* outcomes([
			["outage", () => Effect.succeed(outage), { _tag: "ServiceUnavailable", message: "Notes are offline, password=<redacted>" }],
			["unexpected", () => wireAnswer(), { _tag: "InternalServerError", message: "Something went wrong. Try again." }],
		]);
	},
);

boundaryEngine.it(
	"cancellation stays cancellation without a rejection or a report",
	[],
	function* ({ answer, cancel, cancelled, recordedReports, start }) {
		yield* start();

		yield* cancel();

		yield* outcomes([
			["answer", () => answer(), "cancelled"],
			["cancellation", () => cancelled(), true],
			["reports", () => recordedReports(), []],
		]);
	},
);

const cleanupFault = new Error("cleanup password=private-value");

boundaryEngine.it(
	"a release defect becomes a rejection, retains its fault and reaches the reporter redacted",
	[releaseFails(cleanupFault)],
	function* ({ answer, recordedReports, release, retainedFaults, start }) {
		yield* start();

		yield* release("saved");

		expect(yield* answer()).toBeInstanceOf(InternalServerError);
		yield* outcomes([
			["retained fault", () => retainedFaults(), [cleanupFault]],
			["reported defect", () => recordedReports(), [{ defects: [expect.objectContaining({ message: "cleanup password=<redacted>" })] }]],
		]);
	},
);

boundaryEngine.it(
	"cancellation with a release defect keeps cancellation and reports the normalized fault",
	[releaseFails(cleanupFault)],
	function* ({ answer, cancel, cancelled, recordedReports, retainedFaults, start }) {
		yield* start();

		yield* cancel();

		expect(yield* answer()).toBeInstanceOf(InternalServerError);
		yield* outcomes([
			["cancellation", () => cancelled(), true],
			["retained fault", () => retainedFaults(), [cleanupFault]],
			[
				"reported cancellation and defect",
				() => recordedReports(),
				[{ cancelled: true, defects: [expect.objectContaining({ message: "cleanup password=<redacted>" })] }],
			],
		]);
	},
);
