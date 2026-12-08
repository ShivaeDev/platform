import { expect } from "@effect/vitest";
import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bridge } from "#test/bridge.ts";

bridge.it("MCP calls reach only an open session and strip provider routing fields", [], function* ({ start, call, calls }) {
	yield* start("alice");
	yield* start("bob");
	const reply = yield* call("session-2", "bob-call");

	expect(reply).toMatchObject({ content: [{ text: "bob", type: "text" }], isError: false });

	const refused = yield* call("missing-session", "wrong-call");

	expect(refused).toMatchObject({ isError: true });
	expect(yield* calls()).toStrictEqual([{ args: { question: "which session?" }, callId: "bob-call", session: "bob" }]);
});
bridge.it("constrained permissions deny all tools before allowing the session tools", [], function* ({ start, request }) {
	yield* start("alice");
	yield* request();
	expect(yield* request()).toMatchObject({
		body: {
			permission: [
				{ action: "deny", pattern: "*", permission: "*" },
				{ action: "allow", pattern: "*", permission: "platform_answer" },
			],
		},
		path: "/session",
	});
});
bridge.it("closing a session unregisters its MCP handlers", [], function* ({ start, close, call }) {
	yield* start("alice");
	expect(yield* call("session-1", "before-close")).toMatchObject({ content: [{ text: "alice" }], isError: false });
	yield* close("alice");
	expect(yield* call("session-1", "after-close")).toMatchObject({ content: [{ text: "platform serves no open session session-1" }], isError: true });
});

bridge.it(
	"closing the backend stops the OpenCode server and its event stream",
	[],
	function* ({ closeBackend, eventStreamsAfterClose, serverStopped, start }) {
		yield* start("alice");

		yield* closeBackend();

		yield* outcomes([
			["server process", serverStopped, "stopped"],
			["open event streams", eventStreamsAfterClose, 0],
		]);
	},
);

bridge.it("a tool call that asks for progress hears it before the answer", [], function* ({ callReportingProgress, start }) {
	yield* start("alice");

	const { progress, reply } = yield* callReportingProgress("session-1", "alice-call");

	expect(progress).toStrictEqual([0]);
	expect(reply).toMatchObject({ content: [{ text: "alice", type: "text" }], isError: false });
});

const MEBIBYTE = 1024 * 1024;

bridge.it("a tool call carrying a 512 KiB question reaches alice's tool", [], function* ({ callCarrying, calls, start }) {
	yield* start("alice");

	const answer = yield* callCarrying("session-1", "large-call", MEBIBYTE / 2);

	yield* outcomes([
		["answer", () => Effect.succeed(answer), "answered"],
		[
			"tool calls",
			() => Effect.map(calls(), (made) => made.map(({ callId, session }) => ({ callId, session }))),
			[{ callId: "large-call", session: "alice" }],
		],
	]);
});

bridge.it("a tool call over 1 MiB is answered 413 before alice's tool runs", [], function* ({ callCarrying, calls, start }) {
	yield* start("alice");

	const answer = yield* callCarrying("session-1", "oversized-call", MEBIBYTE);

	yield* outcomes([
		["answer", () => Effect.succeed(answer), "payload too large"],
		["tool calls", () => calls(), []],
	]);
});
