import { Context, Effect, Layer } from "effect";
import { storyKit } from "#server/storyKit.ts";

const unavailable = {
	name: "unavailable mill",
	stages: [],
	verbs: () => ({}),
};

const throwing = storyKit({
	...unavailable,
	create: () => {
		throw new Error("the mill is closed");
	},
});
const failing = storyKit({ ...unavailable, create: () => Effect.fail("the mill is closed") });
const dying = storyKit({
	...unavailable,
	*create() {
		return yield* Effect.die({ reason: "the mill is closed" });
	},
});

throwing.it("creation throws", []);
failing.it("creation fails", []);
dying.it("creation dies", []);

class Inventory extends Context.Service<Inventory, string>()("@shivaedev/test-story/lifecycleFailure/Inventory") {}

const closing = storyKit({
	*create() {
		const engine = { closed: false, sacks: 0 };
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				engine.closed = true;
			}).pipe(Effect.andThen(Effect.die("the mill could not close"))),
		);
		return engine;
	},
	inspect: (engine) =>
		Effect.gen(function* () {
			yield* Effect.yieldNow;
			const inventory = yield* Inventory;
			return { closed: engine.closed, inventory, sacks: engine.sacks };
		}),
	layer: Layer.succeed(Inventory, "grain"),
	name: "closing mill",
	stages: [],
	verbs: (engine, story) => ({
		grind: (sacks: number) => {
			story.tell(`the miller grinds ${sacks} sacks`);
			engine.sacks += sacks;
		},
	}),
});

closing.it("cleanup fails", [], ({ grind }) => {
	grind(2);
});

closing.it("the body and cleanup fail", [], function* ({ grind }) {
	grind(3);
	return yield* Effect.fail("the story failed");
});
