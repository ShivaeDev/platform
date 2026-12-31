import { Redacted } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector, host, logsBecomeEvents } from "#test/app-host/story.ts";

const payload = {
	customerRef: "hidden-customer",
	sealed: Redacted.make("hidden-sealed"),
	sensitiveNote: "hidden-note",
	visible: "ordinary prose stays visible",
};
const EVERYWHERE = ["answer", "log", "report", "trace"];
const masked = { customerRef: "<redacted>", sensitiveNote: "<redacted>", visible: payload.visible };

host.it(
	"a refused call's sensitive fields are masked in the client's answer, the log, the error report and the exported trace, which keep its public prose",
	[collector()],
	function* ({ calls, leaks, logs, reports, spans, stops }) {
		const answer = yield* calls(({ reject }) => reject(payload));
		yield* stops();

		const everywhere = { ...masked, sealed: "<redacted>" };
		yield* outcomes([
			["answer", answer, { _tag: "Rejected", ...masked }],
			["log", () => logs({ message: "diagnostic" }), [{ annotations: everywhere }]],
			["error report", () => reports(), [everywhere]],
			["span", () => spans("reject"), [{ attributes: everywhere }]],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"a crash is logged and reported once with its sensitive fields and the token in its message masked, and its caller hears nothing of it",
	[collector()],
	function* ({ calls, leaks, logs, saidIn, stops }) {
		yield* calls(({ crash }) => crash(payload));
		yield* stops();

		yield* outcomes([
			["answer", () => saidIn("Failed to encode response"), expect.arrayContaining(["answer"])],
			["log", () => logs({ level: "Error", method: "crash" }), [{ message: expect.stringMatching(/^RPC defect/u) }]],
			["what is said of it", () => saidIn("crashed with token=<redacted>"), ["log", "report", "trace"]],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"an answer that does not fit its schema is logged once with its call and the field, and the values of its unmarked private fields reach no log, error report, trace or client",
	[collector()],
	function* ({ calls, leaks, logs, saidIn, stops }) {
		yield* calls(({ exportLink }) => exportLink());
		yield* stops();

		yield* outcomes([
			["log", () => logs({ level: "Error", method: "exportLink" }), [{ message: expect.stringMatching(/^RPC defect/u) }]],
			["the field in the log", () => saidIn("Expected a valid Date", "expiresAt"), EVERYWHERE],
			["the call", () => saidIn("exportLink"), EVERYWHERE],
			["the private link", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"a middleware that crashes on an unreachable database fails only its own call, like a crashing handler, and the log keeps the reason without the database's credentials",
	[],
	function* ({ calls, leaks, saidIn }) {
		const answer = yield* calls(({ guarded }) => guarded());

		yield* outcomes([
			["answer", answer, { _tag: "InternalServerError", message: "Something went wrong. Try again." }],
			["reason", () => saidIn("Cannot reach postgres://<redacted>@localhost/db"), ["log", "report"]],
			["credentials", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"a diary's private note is masked in its answer, log and span, while the board's public note stays readable",
	[collector()],
	function* ({ calls, logs, spans, stops }) {
		const diary = yield* calls(({ saveDiary }) => saveDiary());
		const board = yield* calls(({ postToBoard }) => postToBoard());
		yield* stops();

		const hidden = { note: "<redacted>" };
		const shown = { note: "lunch at noon" };
		yield* outcomes([
			["the diary's answer", diary, hidden],
			["the diary's log", () => logs({ message: "diary refused" }), [{ annotations: hidden }]],
			["the diary's span", () => spans("saveDiary"), [{ attributes: hidden }]],
			["the board's answer", board, shown],
			["the board's log", () => logs({ message: "board refused" }), [{ annotations: shown }]],
			["the board's span", () => spans("postToBoard"), [{ attributes: shown }]],
		]);
	},
);

host.it(
	"a host refuses to start when one call's note is private in its answer and public in its refusal, and names both schemas",
	[],
	function* ({ startsWithNoteBothPrivateAndPublic }) {
		expect(yield* startsWithNoteBothPrivateAndPublic()).toContain(
			'Sensitive field "note" in schema readDiary.success.note conflicts with public field in schema readDiary.error.note',
		);
	},
);

host.it(
	"a declared failure with sensitive fields reaches the app's own client as its own class, each field masked with a value its schema accepts",
	[],
	function* ({ calls, leaks }) {
		const answer = yield* calls(({ maskedFailure }) => maskedFailure());

		yield* outcomes([
			[
				"answer",
				answer,
				{
					_tag: "MaskedRejection",
					active: false,
					count: 0,
					encoded: 1,
					items: [],
					message: "Cannot save",
					nil: null,
					positive: 1,
					profile: { age: 0, city: "<redacted>" },
				},
			],
			["secrets", () => leaks("987654321", "456789", "987123", "private item", "private city"), []],
		]);
	},
);

host.it("a failure with a long list, many fields, deep nesting and long text reaches the app's own client whole", [], function* ({ calls }) {
	const failure = {
		items: Array.from({ length: 500 }, (_, index) => index),
		nested: Array.from({ length: 20 }).reduce((child) => ({ child }), "public leaf"),
		note: "public detail ".repeat(300),
		wide: Object.fromEntries(Array.from({ length: 500 }, (_, index) => [`field${index}`, `public value ${index}`])),
	};

	expect(yield* calls(({ publicFailure }) => publicFailure(failure))).toStrictEqual(failure);
});

host.it(
	"a refused RPC's payload is masked whole on every exported span and in its failure log, which still names the method",
	[collector(), logsBecomeEvents],
	function* ({ calls, leaks, logs, saidIn, stops }) {
		yield* calls(({ saveOrder }) => saveOrder({ comment: "leave it by the side door" }));
		yield* stops();

		yield* outcomes([
			["log", () => logs({ message: "RPC failure", method: "saveOrder" }), [{ level: "Info" }]],
			["trace", () => saidIn("RPC failure", "saveOrder"), ["log", "trace"]],
			["payload", () => leaks("leave it by the side door"), []],
		]);
	},
);
