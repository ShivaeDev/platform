import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";

push.it(
	"a phone that gets a new token for the same device key replaces its old registration, so a message reaches it once",
	[],
	function* ({ deliver, received, register, renewToken, send }) {
		yield* register("alice", "alice's iPhone");
		yield* renewToken("alice", "alice's iPhone");

		const sent = yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* outcomes([
			["phones reached", () => Effect.succeed(sent), { devices: 1 }],
			["alice's iPhone", () => received("alice's iPhone"), [expect.objectContaining({ title: "Water the plants" })]],
		]);
	},
);

push.it("both push tables mark their owner column, so identity's export and erasure find them", [], function* ({ ownedTables }) {
	expect((yield* ownedTables()).sort()).toStrictEqual(["push_answers.owner", "push_devices.owner"]);
});
