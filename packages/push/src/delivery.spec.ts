import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

// With the kit's placeholder and the title "Blumen gießen", this body seals into an APNs payload of exactly 4096 bytes.
const LONGEST = "x".repeat(2836);
const FAMILY = "👨‍👩‍👧";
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
	"a queued message is dropped once its phone, its key, its session or its time is no longer the one it was meant for",
	[],
	function* ({ deliver, endsSessionOn, forget, received, register, renewKey, reRegister, send, stillRegistered, timePasses, uninstall }) {
		for (const phone of [
			"the shared iPhone",
			"the phone with a new key",
			"the forgotten phone",
			"the lost phone",
			"the phone without the app",
			"alice's iPhone",
		]) {
			yield* register("alice", phone);
		}
		yield* register("carol", "carol's iPhone");
		yield* send("alice", FERN);
		yield* send("carol", { ...FERN, lifetime: "1 minute" });

		yield* reRegister("bob", "the shared iPhone");
		yield* renewKey("alice", "the phone with a new key");
		yield* forget("the forgotten phone");
		yield* endsSessionOn("the lost phone");
		yield* uninstall("the phone without the app");
		yield* timePasses("1 minute");
		yield* send("bob", { body: "Bring the ladder", title: "Fix the shelf" });
		yield* deliver();

		yield* outcomes([
			["nothing changed", () => received("alice's iPhone"), [{ title: "Water the plants" }]],
			["bob signed in", () => received("the shared iPhone"), [{ title: "Fix the shelf" }]],
			["new device key", () => received("the phone with a new key"), []],
			["forgotten by the app", () => received("the forgotten phone"), []],
			["signed out from elsewhere", () => received("the lost phone"), []],
			["lifetime passed", () => received("carol's iPhone"), []],
			["app removed", () => received("the phone without the app"), []],
			["phones that alice's next message goes to", () => stillRegistered("alice"), ["the phone with a new key", "alice's iPhone"]],
		]);
	},
);

push.it(
	"a message that fills Apple's 4096 bytes arrives whole, umlauts counted as they travel, and a longer body or title never fails the send but arrives cut after a whole character",
	[providers],
	function* ({ appleRequests, deliver, open, register, send }) {
		yield* register("alice", "alice's iPhone");

		const fits = yield* send("alice", { body: LONGEST, title: "Blumen gießen" });
		const longBody = yield* send("alice", { body: FAMILY.repeat(600), title: "Blumen gießen" });
		const longTitle = yield* send("alice", { body: "", title: FAMILY.repeat(600) });
		yield* deliver();

		const requests = yield* appleRequests("alice's iPhone");
		const opened = yield* Effect.forEach(requests, ({ sealed = "" }) => open("alice's iPhone", sealed));
		const wholeFamilies = expect.stringMatching(new RegExp(`^(${FAMILY}){50,}…$`, "u"));
		yield* outcomes([
			["sent to", [fits, longBody, longTitle], [{ devices: 1 }, { devices: 1 }, { devices: 1 }]],
			["bytes that Apple received", requests.map(({ bytes }) => bytes <= 4096), [true, true, true]],
			[
				"what her phone opens",
				opened.map(({ b, t }) => ({ b, t })),
				expect.arrayContaining([
					{ b: LONGEST, t: "Blumen gießen" },
					{ b: wholeFamilies, t: "Blumen gießen" },
					{ b: "", t: wholeFamilies },
				]),
			],
		]);
	},
);

push.it(
	"every push table marks its owner column, so identity's export and erasure find them, and the phones count as devices, so a new password removes them",
	[],
	function* ({ ownedTables }) {
		expect((yield* ownedTables()).sort()).toStrictEqual([
			"push_answers.owner",
			"push_choices.owner",
			"push_devices.owner of a device",
			"push_standing.owner",
		]);
	},
);
