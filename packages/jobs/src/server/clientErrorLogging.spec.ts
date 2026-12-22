import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clientStartFails, connectionTerminated, connectionTerminatedDuring, failedToStart, running, runtime, stopped } from "#test/runtime/kit.ts";

const terminationLogged = {
	level: "Debug",
	message: { event: "pg_boss_error", message: "terminating connection due to administrator command: password=<redacted>" },
};

runtime.it(
	"a connection termination while the client stops is logged at debug level",
	[connectionTerminatedDuring("shutdown"), running("app")],
	function* ({ logged, stop }) {
		yield* stop("app");

		expect(yield* logged()).toStrictEqual([terminationLogged]);
	},
);

runtime.it(
	"a connection termination during a start that fails is logged at debug level, its secrets redacted, beside the start failure",
	[connectionTerminatedDuring("startup"), clientStartFails("terminating connection due to administrator command")],
	function* ({ logged, start, startup }) {
		yield* start("app", []);

		yield* outcomes([
			["app runtime", () => startup("app"), "start failed with terminating connection due to administrator command"],
			["logs", () => logged(), [terminationLogged]],
		]);
	},
);

const endings = [
	{ given: [stopped("app")], how: "stopped" },
	{ given: [clientStartFails("connection refused"), failedToStart("app")], how: "failed to start" },
];

for (const { given, how } of endings) {
	runtime.it(
		`after the runtime ${how}, its one remaining client listener logs a late connection termination at debug level`,
		given,
		function* ({ emitClientError, errorListeners, logged }) {
			yield* emitClientError(connectionTerminated());

			yield* outcomes([
				["client error listeners", () => errorListeners(), 1],
				["logs", () => logged(), [terminationLogged]],
			]);
		},
	);
}

runtime.it(
	"any other client error is logged at error level, while the runtime runs and after it stopped",
	[running("app")],
	function* ({ emitClientError, logged, stop }) {
		yield* emitClientError(new Error("pg-boss background worker stopped unexpectedly"));
		yield* stop("app");
		yield* emitClientError(new Error("pg-boss pool lost a connection"));

		expect(yield* logged()).toStrictEqual([
			{ level: "Error", message: { event: "pg_boss_error", message: "pg-boss background worker stopped unexpectedly" } },
			{ level: "Error", message: { event: "pg_boss_error", message: "pg-boss pool lost a connection" } },
		]);
	},
);
