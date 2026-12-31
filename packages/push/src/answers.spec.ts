import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

const REMINDER = { actions: { data: { noteId: "fern" }, set: "usual" }, body: "The fern needs water", title: "Water the plants" } as const;
const LOGGED = { action: "log", data: { noteId: "fern" }, owner: "alice" };

push.it(
	"tapping Log it runs the app's handler once with alice, the action and the note, and Dismiss removes the notification",
	[],
	function* ({ answer, deliver, handledAnswers, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");

		const tapped = yield* answer(reminder, "log");
		const tappedAgain = yield* answer(yield* nextPush("alice's tablet"), "log");
		yield* send("alice", REMINDER);
		yield* deliver();
		const dismissed = yield* answer(yield* nextPush("alice's iPhone"), "dismiss");

		yield* outcomes([
			["what the phone opened", reminder, { actions: "usual", answer: expect.stringMatching(/^[\w-]{43}$/u) }],
			["Log it", tapped, { body: "Note fern is logged", outcome: "replaced", title: "Logged" }],
			["Log it on the second phone", tappedAgain, { outcome: "gone" }],
			["Dismiss on another message", dismissed, { outcome: "removed" }],
			["handler runs", () => handledAnswers(), [LOGGED, { ...LOGGED, action: "dismiss" }]],
		]);
	},
);

push.it(
	"an answer whose handler failed stays open, and two phones that then tap at the same moment get one run between them",
	[],
	function* ({ answer, answerFailsOnce, answerFromTwoPhones, deliver, handledAnswers, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");

		yield* answerFailsOnce();
		const failed = yield* Effect.flip(answer(reminder, "log"));
		const tapped = yield* answerFromTwoPhones(reminder, "log");

		yield* outcomes([
			["while the handler fails", failed.message, "The answer route answered 500, which no phone understands"],
			["the two taps", tapped.map(({ outcome }) => outcome).sort(), ["gone", "replaced"]],
			["handler runs", () => handledAnswers(), [LOGGED]],
		]);
	},
);

push.it(
	"an answer that is forged, a week old, malformed or oversized runs no handler",
	[],
	function* ({ answer, deliver, handledAnswers, nextPush, postAnswer, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");
		const forged = yield* answer({ ...reminder, answer: "A".repeat(43) }, "log");
		yield* timePasses("7 days");

		yield* outcomes([
			["a token the server never issued, while the real one is open", forged, { outcome: "gone" }],
			["a week after the message", () => answer(reminder, "log"), { outcome: "gone" }],
			["no action", () => postAnswer(JSON.stringify({ answer: reminder.answer })), 400],
			["over the host's body limit", () => postAnswer("x".repeat(1024 * 1024 + 1)), 413],
			["handler runs", () => handledAnswers(), []],
		]);
	},
);

push.it(
	"what alice types under a message with a picture reaches the app's handler with the answer",
	[],
	function* ({ deliver, handledAnswers, nextPush, register, reply, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", { ...REMINDER, picture: "/photos/fern.jpg" });
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");
		yield* reply(reminder, "log", "half a can");

		yield* outcomes([
			["the picture", reminder.picture, "/photos/fern.jpg"],
			["handler runs", () => handledAnswers(), [{ ...LOGGED, text: "half a can" }]],
		]);
	},
);
