import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

push.it(
	"a message to alice reaches her phone sealed, and the phone opens its title, body and route with no action buttons",
	[],
	function* ({ deliver, received, register, send }) {
		yield* register("alice", "alice's iPhone");

		yield* send("alice", { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" });
		yield* deliver();

		expect(yield* received("alice's iPhone")).toStrictEqual([
			{ body: "The fern needs water", id: expect.any(String), route: "/notes/fern", title: "Water the plants" },
		]);
	},
);

push.it("a message reaches every phone of its owner and none of another person's", [], function* ({ deliver, received, register, send }) {
	yield* register("alice", "alice's iPhone");
	yield* register("alice", "alice's tablet", "android");
	yield* register("bob", "bob's iPhone");

	const sent = yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
	yield* deliver();

	yield* outcomes([
		["phones reached", () => Effect.succeed(sent), { devices: 2 }],
		["alice's iPhone", () => received("alice's iPhone"), [{ title: "Water the plants" }]],
		["alice's tablet", () => received("alice's tablet"), [{ title: "Water the plants" }]],
		["bob's iPhone", () => received("bob's iPhone"), []],
	]);
});

push.it(
	"a phone registered again by bob receives bob's messages and no longer alice's",
	[],
	function* ({ deliver, received, register, send, reRegister }) {
		yield* register("alice", "the shared iPhone");
		yield* reRegister("bob", "the shared iPhone");

		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* send("bob", { body: "Bring the ladder", title: "Fix the shelf" });
		yield* deliver();

		expect(yield* received("the shared iPhone")).toStrictEqual([expect.objectContaining({ title: "Fix the shelf" })]);
	},
);

push.it("a phone the app forgot receives nothing more", [], function* ({ deliver, forget, received, register, send }) {
	yield* register("alice", "alice's iPhone");
	yield* forget("alice's iPhone");

	const sent = yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
	yield* deliver();

	expect(sent).toStrictEqual({ devices: 0 });
	expect(yield* received("alice's iPhone")).toStrictEqual([]);
});

push.it("a phone forgotten after the message was queued receives nothing", [], function* ({ deliver, forget, received, register, send }) {
	yield* register("alice", "alice's iPhone");
	yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

	yield* forget("alice's iPhone");
	yield* deliver();

	expect(yield* received("alice's iPhone")).toStrictEqual([]);
});

push.it(
	"a phone whose app was removed is forgotten when its provider says so, and alice's next message goes to no phone",
	[],
	function* ({ deliver, received, register, send, uninstall }) {
		yield* register("alice", "alice's iPhone");
		yield* uninstall("alice's iPhone");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

		yield* deliver();

		yield* outcomes([
			["phones reached by the next message", () => send("alice", { body: "Bring the ladder", title: "Fix the shelf" }), { devices: 0 }],
			["alice's iPhone", () => received("alice's iPhone"), []],
		]);
	},
);

push.it(
	"a message whose payload would pass 4 KB is refused before it is queued and reaches no phone",
	[],
	function* ({ deliver, received, register, send }) {
		yield* register("alice", "alice's iPhone");

		const sent = yield* send("alice", { body: "x".repeat(3000), title: "Water the plants" });
		yield* deliver();

		expect(sent).toMatch(/^refused: \d+ bytes is too large$/u);
		expect(yield* received("alice's iPhone")).toStrictEqual([]);
	},
);

push.it("a message just under 4 KB is still sent", [], function* ({ deliver, received, register, send }) {
	yield* register("alice", "alice's iPhone");

	yield* send("alice", { body: "x".repeat(2800), title: "Water the plants" });
	yield* deliver();

	expect(yield* received("alice's iPhone")).toStrictEqual([expect.objectContaining({ body: "x".repeat(2800) })]);
});
