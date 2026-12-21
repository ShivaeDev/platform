import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

// With the "My Notes" placeholder and the title "Water the plants", this body seals into an APNs payload of exactly 4096 bytes.
const MAX_BODY = 2883;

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
	"a message queued for alice is dropped when bob registers the same phone before it is delivered",
	[],
	function* ({ deliver, received, register, reRegister, send }) {
		yield* register("alice", "the shared iPhone");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

		yield* reRegister("bob", "the shared iPhone");
		yield* deliver();

		expect(yield* received("the shared iPhone")).toStrictEqual([]);
	},
);

push.it(
	"a message queued before the phone made a new device key is dropped instead of reaching it as an unreadable seal",
	[],
	function* ({ deliver, received, register, renewKey, send }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

		yield* renewKey("alice", "alice's iPhone");
		yield* deliver();

		expect(yield* received("alice's iPhone")).toStrictEqual([]);
	},
);

push.it("a message whose lifetime passes before delivery is dropped", [], function* ({ deliver, received, register, send, timePasses }) {
	yield* register("alice", "alice's iPhone");
	yield* send("alice", { body: "The fern needs water", lifetime: "1 minute", title: "Water the plants" });

	yield* timePasses("1 minute");
	yield* deliver();

	expect(yield* received("alice's iPhone")).toStrictEqual([]);
});

push.it("a collapse id reaches an Android phone inside the seal", [], function* ({ deliver, received, register, send }) {
	yield* register("alice", "alice's tablet", "android");

	yield* send("alice", { body: "The fern needs water", collapseId: "fern", title: "Water the plants" });
	yield* deliver();

	expect(yield* received("alice's tablet")).toStrictEqual([expect.objectContaining({ collapseId: "fern" })]);
});

push.it("a collapse id over APNs' 64 bytes is refused before anything is queued", [], function* ({ register, send }) {
	yield* register("alice", "alice's iPhone");

	expect(yield* send("alice", { body: "The fern needs water", collapseId: "f".repeat(65), title: "Water the plants" })).toBe(
		"refused: a collapse id of 65 bytes is too long",
	);
});

push.it(
	"a message whose payload comes to exactly 4096 bytes is sent, and four bytes more is refused before anything is queued",
	[],
	function* ({ deliver, received, register, send }) {
		yield* register("alice", "alice's iPhone");

		const fits = yield* send("alice", { body: "x".repeat(MAX_BODY), title: "Water the plants" });
		const over = yield* send("alice", { body: "x".repeat(MAX_BODY + 1), title: "Water the plants" });
		const collapsed = yield* send("alice", { body: "x".repeat(MAX_BODY), collapseId: "fern", title: "Water the plants" });
		yield* deliver();

		yield* outcomes([
			["exactly 4096 bytes", () => Effect.succeed(fits), { devices: 1 }],
			["one more character", () => Effect.succeed(over), "refused: 4100 bytes is too large"],
			["the same body with a collapse id", () => Effect.succeed(collapsed), expect.stringMatching(/^refused: \d+ bytes is too large$/u)],
			["alice's iPhone", () => received("alice's iPhone"), [expect.objectContaining({ body: "x".repeat(MAX_BODY) })]],
		]);
	},
);
