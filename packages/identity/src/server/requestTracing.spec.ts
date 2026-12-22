import { Effect } from "effect";
import { expect } from "vitest";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { tracePolicy, tracing } from "#test/rpc/tracingStory.ts";

const redactedRegistration = {
	devices: [{ name: "phone", refreshToken: "<redacted>" }],
	email: "alice@example.test",
	note: "<redacted>",
	password: "<redacted>",
	profile: { apiKey: "<redacted>", nickname: "alice" },
};

tracing.it("a caller's request id reaches the handler, its logs and the RPC server span", [], function* ({ echo, echoLogs, serverSpanAttributes }) {
	const seen = yield* echo("trace-7f3a");

	yield* outcomes([
		["handler", () => Effect.succeed(seen), "trace-7f3a"],
		["handler's logs", () => echoLogs(), [{ requestId: "trace-7f3a", "rpc.method": "Echo" }]],
		["server span", () => serverSpanAttributes(), [{ "request.id": "trace-7f3a", "rpc.method": "Echo" }]],
	]);
});

tracing.it("each request whose request id is missing, spans two lines or is overlong gets a generated id of its own", [], function* ({ echo }) {
	yield* outcomes([
		["no request id", () => echo(), "generated id 1"],
		["no request id again", () => echo(), "generated id 2"],
		["two lines", () => echo("has spaces\nand newline"), "generated id 3"],
		["overlong", () => echo("x".repeat(1000)), "generated id 4"],
	]);
});

tracing.it(
	"a taken email reaches the caller as a conflict on that field and is logged once as a failure, with the payload's secrets redacted",
	[],
	function* ({ defectLogs, failureLogs, register, secretsInLogs }) {
		const answer = yield* register();

		yield* outcomes([
			["caller", () => Effect.succeed(answer), "failed with Conflict on email: Email already registered"],
			["failure logs", () => failureLogs(), [{ failure: "Conflict", method: "Register", payload: redactedRegistration }]],
			["defect logs", () => defectLogs(), []],
			["secrets in the logs", () => secretsInLogs(), []],
		]);
	},
);

tracing.it(
	"an outside service's plain-text failure reaches the caller as it is and is logged once as an unknown failure",
	[],
	function* ({ defectLogs, externalRejection, failureLogs }) {
		const answer = yield* externalRejection();

		yield* outcomes([
			["caller", () => Effect.succeed(answer), "failed with upstream rate limit"],
			["failure logs", () => failureLogs(), [{ failure: "unknown", method: "ExternalRejection" }]],
			["defect logs", () => defectLogs(), []],
		]);
	},
);

tracing.it(
	"a crash reaches the caller as a crash and is logged once as a defect, with the payload's secrets redacted",
	[],
	function* ({ crash, defectLogs, failureLogs, secretsInLogs }) {
		const answer = yield* crash();

		yield* outcomes([
			["caller", () => Effect.succeed(answer), "died with boom"],
			["defect logs", () => defectLogs(), [{ method: "Crash", payload: redactedRegistration }]],
			["failure logs", () => failureLogs(), []],
			["secrets in the logs", () => secretsInLogs(), []],
		]);
	},
);

tracing.it(
	"a request its caller cancels ends interrupted and is logged neither as a failure nor as a defect",
	[],
	function* ({ cancel, defectLogs, failureLogs }) {
		const answer = yield* cancel();

		yield* outcomes([
			["caller", () => Effect.succeed(answer), "interrupted"],
			["defect logs", () => defectLogs(), []],
			["failure logs", () => failureLogs(), []],
		]);
	},
);

tracing.it(
	"an app that also treats email as sensitive gets it redacted in the failure log",
	[tracePolicy("the app also treats email as sensitive", { sensitive: (key) => isSensitiveKey(key) || key === "email" })],
	function* ({ failureLogs, register }) {
		yield* register();

		expect(yield* failureLogs()).toStrictEqual([
			{ failure: "Conflict", method: "Register", payload: { ...redactedRegistration, email: "<redacted>" } },
		]);
	},
);
