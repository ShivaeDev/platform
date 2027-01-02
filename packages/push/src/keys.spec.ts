import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

push.it(
	"alice has several tasks on both her phones: one changes, one comes again and one goes, and each leaves the others as they are",
	[],
	function* ({ deliver, received, register, showing, taskIs, tellsOfTask, withdrawsTask }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		const onBoth = Effect.all([showing("alice's Android"), showing("alice's iPhone")]).pipe(
			Effect.map((phones) => phones.map((phone) => phone.map(({ key, look }) => `${key} is ${look?.picture}`).sort())),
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
			["what a task says", rang[0], { from: "Garden, via Claude", look: { name: "garden", picture: "dry" }, title: "Water the fern" }],
			["the fern changed", changed, Array.from({ length: 2 }, () => ["fern is wet", "palm is dry", "rose is dry"])],
			["which rang", [rang.length, rangAfterChange.length], [3, 3]],
			["the palm came again", again, Array.from({ length: 2 }, () => ["fern is wet", "palm is wet", "rose is dry"])],
			["the fern taken back", without, Array.from({ length: 2 }, () => ["palm is wet", "rose is dry"])],
			["all taken back", () => onBoth, [[], []]],
		]);
	},
);
