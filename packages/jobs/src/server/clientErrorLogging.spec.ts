import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	clientStartFails,
	clientStopFails,
	connectionTerminated,
	connectionTerminatedDuring,
	failedToStart,
	running,
	runtime,
	stopped,
} from "#test/runtime/kit.ts";

const terminationLogged = {
	level: "Debug",
	message: { event: "pg_boss_error", message: "terminating connection due to administrator command: password=<redacted>" },
};

runtime.it(
	"a connection termination while the client starts is logged at debug level with its secrets redacted",
	[connectionTerminatedDuring("startup")],
	function* ({ logged, start }) {
		yield* start("app", []);

		expect(yield* logged()).toStrictEqual([terminationLogged]);
	},
);

runtime.it(
	"a connection termination while the client stops is logged at debug level",
	[connectionTerminatedDuring("shutdown"), running("app")],
	function* ({ logged, stop }) {
		yield* stop("app");

		expect(yield* logged()).toStrictEqual([terminationLogged]);
	},
);

runtime.it(
	"a connection termination during a start that fails is logged at debug level beside the start failure",
	[connectionTerminatedDuring("startup"), clientStartFails("terminating connection due to administrator command")],
	function* ({ logged, start, startup }) {
		yield* start("app", []);

		yield* outcomes([
			["app runtime", () => startup("app"), "start failed with terminating connection due to administrator command"],
			["logs", () => logged(), [terminationLogged]],
		]);
	},
);

const stopFailureLogged = { level: "Error", message: "stop failed with connection lost" };

const endings = [
	{ given: [stopped("app")], how: "stopped", logs: [terminationLogged] },
	{
		given: [clientStopFails("connection lost"), stopped("app")],
		how: "stopped and its client's stop failed",
		logs: [stopFailureLogged, terminationLogged],
	},
	{ given: [stopped("app", [], { stop: { close: false } })], how: "stopped and kept its pool open", logs: [terminationLogged] },
	{ given: [clientStartFails("connection refused"), failedToStart("app")], how: "failed to start", logs: [terminationLogged] },
	{
		given: [clientStartFails("connection refused"), clientStopFails("connection lost"), failedToStart("app")],
		how: "failed to start and logged its failed cleanup",
		logs: [stopFailureLogged, terminationLogged],
	},
];

for (const ending of endings) {
	runtime.it(
		`after the runtime ${ending.how}, its one remaining client listener logs a late connection termination at debug level`,
		ending.given,
		function* ({ emitClientError, errorListeners, logged }) {
			yield* emitClientError(connectionTerminated());

			yield* outcomes([
				["client error listeners", () => errorListeners(), 1],
				["logs", () => logged(), ending.logs],
			]);
		},
	);
}

runtime.it("after the runtime stops, any other client error is logged at error level", [stopped("app")], function* ({ emitClientError, logged }) {
	yield* emitClientError(new Error("pg-boss background worker stopped unexpectedly"));

	expect(yield* logged()).toStrictEqual([
		{ level: "Error", message: { event: "pg_boss_error", message: "pg-boss background worker stopped unexpectedly" } },
	]);
});

runtime.it("while the runtime runs, a client error is logged at error level", [running("app")], function* ({ emitClientError, logged }) {
	yield* emitClientError(new Error("pg-boss background worker stopped unexpectedly"));

	expect(yield* logged()).toStrictEqual([
		{ level: "Error", message: { event: "pg_boss_error", message: "pg-boss background worker stopped unexpectedly" } },
	]);
});
