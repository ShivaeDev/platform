import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

const REMINDER = {
	body: "The fern needs water",
	buttons: [
		{ answer: { _tag: "Log", noteId: "fern" }, title: "Log it" },
		{ answer: { _tag: "Dismiss", noteId: "fern" }, title: "Dismiss" },
		{ opens: "/notes/fern", title: "Look" },
	],
	title: "Water the plants",
} as const;
const LOGGED = { answer: { _tag: "Log", noteId: "fern" }, owner: "alice" } as const;

push.it(
	"tapping Log it runs the app's handler once with alice and the answer that the button carries, and Dismiss removes the notification",
	[],
	function* ({ answer, deliver, handledAnswers, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");

		const tapped = yield* answer(reminder, "Log it");
		const tappedAgain = yield* answer(yield* nextPush("alice's tablet"), "Log it");
		yield* send("alice", REMINDER);
		yield* deliver();
		const dismissed = yield* answer(yield* nextPush("alice's iPhone"), "Dismiss");

		yield* outcomes([
			[
				"what the phone opened",
				reminder,
				{
					answer: expect.stringMatching(/^[\w-]{43}$/u),
					buttons: [{ title: "Log it" }, { title: "Dismiss" }, { opens: "/notes/fern", title: "Look" }],
				},
			],
			["Log it", tapped, { body: "Note fern is logged", outcome: "replaced", title: "Logged" }],
			["Log it on the second phone", tappedAgain, { outcome: "gone" }],
			["Dismiss on another message", dismissed, { outcome: "removed" }],
			["handler runs", () => handledAnswers(), [LOGGED, { ...LOGGED, answer: { _tag: "Dismiss", noteId: "fern" } }]],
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
		const failed = yield* Effect.flip(answer(reminder, "Log it"));
		const tapped = yield* answerFromTwoPhones(reminder, "Log it");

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
		const forged = yield* answer({ ...reminder, answer: "A".repeat(43) }, "Log it");
		const opened = yield* answer(reminder, "Look");
		yield* timePasses("7 days");

		yield* outcomes([
			["a token the server never issued, while the real one is open", forged, { outcome: "gone" }],
			["a week after the message", () => answer(reminder, "Log it"), { outcome: "gone" }],
			["no button", () => postAnswer(JSON.stringify({ answer: reminder.answer })), 400],
			["the button that only opens the app", opened, { outcome: "gone" }],
			["over the host's body limit", () => postAnswer("x".repeat(1024 * 1024 + 1)), 413],
			["handler runs", () => handledAnswers(), []],
		]);
	},
);

push.it(
	"what alice types under a message with a picture reaches the app's handler in the answer",
	[],
	function* ({ deliver, handledAnswers, nextPush, register, reply, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", {
			...REMINDER,
			buttons: [{ answer: { _tag: "Tell", noteId: "fern" }, reply: "What did you do?", title: "Write" }],
			picture: "/photos/fern.jpg",
		});
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");
		const told = yield* reply(reminder, "Write", "half a can");

		yield* outcomes([
			["the picture", reminder.picture, "/photos/fern.jpg"],
			["handler runs", () => handledAnswers(), [{ answer: { _tag: "Tell", noteId: "fern", text: "half a can" }, owner: "alice" }]],
			["what the phone shows then", told, { body: "half a can", outcome: "replaced", title: "Logged" }],
		]);
	},
);

push.it(
	"once the app no longer knows an answer, its button says that it is gone, and the other buttons beside such a one go on",
	[],
	function* ({ answer, appForgetsToLog, deliver, nextPush, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", REMINDER);
		yield* send("alice", REMINDER);
		yield* deliver();
		const reminder = yield* nextPush("alice's iPhone");
		const another = yield* nextPush("alice's iPhone");
		yield* appForgetsToLog();

		yield* outcomes([
			["Log it", () => answer(reminder, "Log it"), { outcome: "gone" }],
			["Dismiss", () => answer(another, "Dismiss"), { outcome: "removed" }],
		]);
	},
);
