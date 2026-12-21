import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

const REMINDER = { actions: { data: { noteId: "fern" }, set: "usual" }, body: "The fern needs water", title: "Water the plants" } as const;

push.it("a message with actions carries its action set and an answer token inside the seal", [], function* ({ deliver, nextPush, register, send }) {
	yield* register("alice", "alice's iPhone");

	yield* send("alice", REMINDER);
	yield* deliver();

	expect(yield* nextPush("alice's iPhone")).toStrictEqual({
		actions: "usual",
		answer: expect.stringMatching(/^[\w-]{43}$/u),
		body: "The fern needs water",
		id: expect.any(String),
		title: "Water the plants",
	});
});

push.it(
	"tapping Log it runs the app's handler with alice, the action and the message's data, and the notification shows the handler's text",
	[],
	function* ({ answer, deliver, handledAnswers, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");

		const answered = yield* answer(reminder, "log");

		yield* outcomes([
			["notification", () => Effect.succeed(answered), { body: "Note fern is logged", outcome: "replaced", title: "Logged" }],
			["handled answers", () => handledAnswers(), [{ action: "log", data: { noteId: "fern" }, owner: "alice" }]],
		]);
	},
);

push.it("an answer the handler gives no text removes the notification", [], function* ({ answer, deliver, nextPush, register, send }) {
	yield* register("alice", "alice's iPhone");
	yield* send("alice", REMINDER);
	yield* deliver();

	expect(yield* answer(yield* nextPush("alice's iPhone"), "dismiss")).toStrictEqual({ outcome: "removed" });
});

push.it(
	"an answer already given on one phone is gone on the other, and the handler ran once",
	[],
	function* ({ answer, deliver, handledAnswers, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* register("alice", "alice's tablet", "android");
		yield* send("alice", REMINDER);
		yield* deliver();
		yield* answer(yield* nextPush("alice's iPhone"), "log");

		const second = yield* answer(yield* nextPush("alice's tablet"), "log");

		expect(second).toStrictEqual({ outcome: "gone" });
		expect(yield* handledAnswers()).toHaveLength(1);
	},
);

push.it(
	"an answer past the app's one-day lifetime is gone and runs no handler",
	[],
	function* ({ answer, deliver, handledAnswers, nextPush, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");

		yield* timePasses("1 day");

		expect(yield* answer(reminder, "log")).toStrictEqual({ outcome: "gone" });
		expect(yield* handledAnswers()).toStrictEqual([]);
	},
);

push.it("an answer token the server never issued is gone", [], function* ({ answer, handledAnswers }) {
	const forged = { answer: "A".repeat(43), body: "Water the plants", title: "Water the plants" };

	expect(yield* answer(forged, "log")).toStrictEqual({ outcome: "gone" });
	expect(yield* handledAnswers()).toStrictEqual([]);
});

push.it(
	"an answer whose handler failed answers 500 and stays open, and the next tap runs the handler",
	[],
	function* ({ answer, answerFailsOnce, deliver, handledAnswers, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");
		yield* answerFailsOnce();
		expect((yield* Effect.flip(answer(reminder, "log"))).message).toBe("The answer route answered 500, which no phone understands");

		const retried = yield* answer(reminder, "log");

		expect(retried).toMatchObject({ outcome: "replaced", title: "Logged" });
		expect(yield* handledAnswers()).toHaveLength(1);
	},
);
