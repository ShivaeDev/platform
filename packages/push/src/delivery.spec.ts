import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

// Sealing grows in steps of four bytes, so with the kit's placeholder this is the longest body that fits.
const MAX_BODY = 2871;
const FERN = { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" } as const;

push.it(
	"a message to alice reaches her iPhone once although its token was renewed, reaches her tablet too, and never reaches bob",
	[],
	function* ({ deliver, received, register, renewToken, send }) {
		yield* register("alice", "alice's iPhone");
		yield* renewToken("alice", "alice's iPhone");
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* register("bob", "bob's iPhone");

		const sent = yield* send("alice", FERN);
		yield* deliver();

		const opened = [{ ...FERN, id: expect.any(String) }];
		yield* outcomes([
			["phones the message goes to", sent, { devices: 2 }],
			["alice's iPhone", () => received("alice's iPhone"), opened],
			["alice's tablet", () => received("alice's tablet"), opened],
			["bob's iPhone", () => received("bob's iPhone"), []],
		]);
	},
);

push.it(
	"a queued message is dropped once its phone, its key or its time is no longer the one it was meant for",
	[],
	function* ({ deliver, forget, received, register, renewKey, reRegister, send, stillRegistered, timePasses, uninstall }) {
		for (const phone of ["the shared iPhone", "the phone with a new key", "the forgotten phone", "the phone without the app", "alice's iPhone"]) {
			yield* register("alice", phone);
		}
		yield* register("carol", "carol's iPhone");
		yield* send("alice", FERN);
		yield* send("carol", { ...FERN, lifetime: "1 minute" });

		yield* reRegister("bob", "the shared iPhone");
		yield* renewKey("alice", "the phone with a new key");
		yield* forget("the forgotten phone");
		yield* uninstall("the phone without the app");
		yield* timePasses("1 minute");
		yield* send("bob", { body: "Bring the ladder", title: "Fix the shelf" });
		yield* deliver();

		yield* outcomes([
			["nothing changed", () => received("alice's iPhone"), [{ title: "Water the plants" }]],
			["bob signed in", () => received("the shared iPhone"), [{ title: "Fix the shelf" }]],
			["new device key", () => received("the phone with a new key"), []],
			["forgotten by the app", () => received("the forgotten phone"), []],
			["lifetime passed", () => received("carol's iPhone"), []],
			["app removed", () => received("the phone without the app"), []],
			["phones that alice's next message goes to", () => stillRegistered("alice"), ["the phone with a new key", "alice's iPhone"]],
		]);
	},
);

push.it(
	"a message that makes Apple's request exactly 4096 bytes is sent, and one more character is refused before anything is queued",
	[providers],
	function* ({ appleRequests, deliver, register, send }) {
		yield* register("alice", "alice's iPhone");

		const fits = yield* send("alice", { body: "x".repeat(MAX_BODY), title: "Water the plants" });
		const over = yield* send("alice", { body: "x".repeat(MAX_BODY + 1), title: "Water the plants" });
		yield* deliver();

		yield* outcomes([
			["fits", fits, { devices: 1 }],
			["one more character", over, "refused: 4100 bytes is too large"],
			["requests to Apple", () => Effect.map(appleRequests("alice's iPhone"), (requests) => requests.map(({ bytes }) => bytes)), [4096]],
		]);
	},
);

push.it("both push tables mark their owner column, so identity's export and erasure find them", [], function* ({ ownedTables }) {
	expect((yield* ownedTables()).sort()).toStrictEqual(["push_answers.owner", "push_devices.owner"]);
});
