import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";
import { googleTurnsAway, providers } from "#test/traits.ts";

push.it(
	"alice has several tasks on both her phones: one changes, one comes again and one goes, and each leaves the others as they are",
	[],
	function* ({ deliver, received, register, showing, taskIs, tellsOfTask, withdrawsTask }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		const onBoth = Effect.all([showing("alice's Android"), showing("alice's iPhone")]).pipe(
			Effect.map((phones) => phones.map((phone) => phone.map(({ key, look }) => `${key} is ${look?.replace("garden/", "")}`).sort())),
		);
		yield* tellsOfTask("alice", "fern", "dry");
		yield* tellsOfTask("alice", "palm", "dry");
		yield* tellsOfTask("alice", "rose", "dry");
		yield* deliver();
		const rang = yield* received("alice's iPhone");

		yield* taskIs("alice", "fern", "wet");
		yield* deliver();
		const changed = yield* onBoth;
		const rangAfterChange = yield* received("alice's iPhone");
		yield* tellsOfTask("alice", "palm", "wet");
		yield* deliver();
		const again = yield* onBoth;
		yield* withdrawsTask("alice", "fern");
		yield* deliver();
		const without = yield* onBoth;
		yield* withdrawsTask("alice");
		yield* deliver();

		yield* outcomes([
			["what a task says", rang[0], { from: "Garden, via Claude", look: "garden/dry", title: "Water the fern" }],
			["the fern changed", changed, Array.from({ length: 2 }, () => ["fern is wet", "palm is dry", "rose is dry"])],
			["which rang", [rang.length, rangAfterChange.length], [3, 3]],
			["the palm came again", again, Array.from({ length: 2 }, () => ["fern is wet", "palm is wet", "rose is dry"])],
			["the fern taken back", without, Array.from({ length: 2 }, () => ["palm is wet", "rose is dry"])],
			["all taken back", () => onBoth, [[], []]],
		]);
	},
);

push.it("two requests that remind alice of the same task at the same moment leave one on her iPhone", [], function* (kit) {
	const { deliver, register, showing, tellsOfTaskTwiceAtOnce } = kit;
	yield* register("alice", "alice's iPhone");
	yield* tellsOfTaskTwiceAtOnce("alice", "fern");
	yield* deliver();
	expect((yield* showing("alice's iPhone")).map(({ key }) => key)).toStrictEqual(["fern"]);
});

push.it(
	"a reminder without a key that comes again takes the place of the earlier one on both phones",
	[],
	function* ({ deliver, register, showing, tellsOfHarvest }) {
		yield* register("alice", "alice's iPhone");
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* tellsOfHarvest("alice", "plums");
		yield* deliver();
		yield* tellsOfHarvest("alice", "pears");
		yield* deliver();
		function titles(phone: string) {
			return Effect.map(showing(phone), (shown) => shown.map(({ title }) => title));
		}
		yield* outcomes([
			["alice's iPhone", () => titles("alice's iPhone"), ["Pick the pears"]],
			["alice's Android", () => titles("alice's Android"), ["Pick the pears"]],
		]);
	},
);

push.it("one phone answers a task before its change and the other after it, and the handler runs once", [], function* (kit) {
	const { answer, deliver, handledAnswers, nextPush, register, showing, taskIs, tellsOfTask } = kit;
	yield* register("alice", "alice's iPhone");
	yield* register("alice", "alice's Android", { platform: "android" });
	yield* tellsOfTask("alice", "fern", "dry");
	yield* deliver();
	const before = yield* nextPush("alice's iPhone");
	yield* taskIs("alice", "fern", "wet");
	yield* deliver();
	const [after = before] = yield* showing("alice's Android");
	yield* answer(before, "Watered it");
	yield* outcomes([
		["the change reached the Android phone", after.look, "garden/wet"],
		["its answer", () => answer(after, "Watered it"), { outcome: "gone" }],
		["handler runs", () => Effect.map(handledAnswers(), ({ length }) => length), 1],
	]);
});

push.it(
	"a task that the app took back while Google was out of reach does not come to the phone later",
	[providers, googleTurnsAway("alice's Android", { body: "{}", status: 503 })],
	function* ({ deliver, googleRequests, tellsOfTask, timePasses, withdrawsTask }) {
		yield* tellsOfTask("alice", "fern", "dry");
		yield* Effect.exit(deliver());
		yield* withdrawsTask("alice", "fern");
		yield* deliver();
		yield* timePasses("5 minutes");
		expect((yield* googleRequests("alice's Android")).map(({ message }) => message)).toStrictEqual([
			expect.objectContaining({ data: expect.objectContaining({ s: expect.any(String) }) }),
			expect.objectContaining({ data: { w: expect.any(String) } }),
		]);
	},
);

push.it(
	"an iPhone without Live Activities shows a task that comes again in the place of the earlier one",
	[providers],
	function* ({ allowsNoLiveActivities, appleRequests, deliver, register, tellsOfTask }) {
		yield* register("alice", "alice's iPhone");
		yield* allowsNoLiveActivities("alice", "alice's iPhone");
		yield* tellsOfTask("alice", "fern", "dry");
		yield* tellsOfTask("alice", "oak", "dry");
		yield* deliver();
		yield* tellsOfTask("alice", "fern", "wet");
		yield* deliver();
		const places = (yield* appleRequests("alice's iPhone")).map(({ headers }) => headers["apns-collapse-id"]);
		expect([places.length, new Set(places).size]).toStrictEqual([3, 2]);
	},
);
