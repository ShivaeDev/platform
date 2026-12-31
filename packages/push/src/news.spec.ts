import { DateTime, Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { STORY_START } from "#test/fixture.ts";
import { push } from "#test/push.ts";

const COMMENT = { body: "Open it to read more.", route: "/notes/fern", title: "bob wrote on your note" };
const REMINDER = { body: "The fern needs water", title: "Water the plants" };

push.it(
	"alice hears of a kind that starts off only once she turns it on, of no kind she turned off, and what she chose is nobody else's choice",
	[],
	function* ({ deliver, received, register, send, tellsOfComment, turns }) {
		yield* register("alice", "alice's iPhone");
		yield* register("carol", "carol's iPhone");
		yield* tellsOfComment("alice", { author: "bob", noteId: "fern" });
		yield* turns("alice", "comments", true);
		yield* turns("alice", "notes", false);
		yield* tellsOfComment("alice", { author: "bob", noteId: "fern" });
		yield* tellsOfComment("carol", { author: "bob", noteId: "fern" });
		const toAlice = yield* send("alice", REMINDER);
		yield* send("carol", REMINDER);
		yield* deliver();

		yield* outcomes([
			["phones the reminder goes to", toAlice, { devices: 0 }],
			["alice's iPhone", () => received("alice's iPhone"), [COMMENT]],
			["carol's iPhone", () => received("carol's iPhone"), [REMINDER]],
		]);
	},
);

push.it(
	"a reminder that stays leaves alice's phones once the app takes it back, although she turned its kind off, and nothing else leaves",
	[],
	function* ({ allowsNoLiveActivities, deliver, register, send, showing, tellsOfHarvest, turns, withdrawsHarvest }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		yield* register("alice", "alice's old iPhone");
		yield* allowsNoLiveActivities("alice", "alice's old iPhone");
		yield* register("bob", "bob's Android", { platform: "android" });
		yield* tellsOfHarvest("alice", "plums");
		yield* tellsOfHarvest("bob", "pears");
		yield* send("alice", REMINDER);
		yield* deliver();
		const before = yield* showing("alice's Android");
		yield* turns("alice", "harvest", false);
		yield* withdrawsHarvest("alice");
		yield* deliver();

		const until = DateTime.addDuration(STORY_START, "14 hours");
		const plums = { chip: "Harvest", kind: "harvest", label: "Something is ripe", staysUntil: until, title: "Pick the plums" };
		yield* outcomes([
			["alice's Android before", before, [plums, REMINDER]],
			["alice's Android", () => showing("alice's Android"), [REMINDER]],
			["alice's iPhone", () => showing("alice's iPhone"), [REMINDER]],
			["alice's iPhone without Live Activities", () => showing("alice's old iPhone"), [plums, REMINDER]],
			["bob's Android", () => showing("bob's Android"), [{ title: "Pick the pears" }]],
		]);
	},
);

push.it(
	"each kind makes itself noticed in its own way, and one that says nothing rings as the phone does",
	[],
	function* ({ allowsNoLiveActivities, deliver, received, register, send, tellsOfFrost, tellsOfLeak }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		yield* allowsNoLiveActivities("alice", "alice's iPhone");
		yield* tellsOfFrost("alice", "lemon tree");
		yield* tellsOfLeak("alice", "fern");
		yield* send("alice", REMINDER);
		yield* deliver();

		function noticed(phone: string) {
			return Effect.map(received(phone), (pushes) => pushes.map(({ kind, sound, urgency }) => ({ kind, sound, urgency })));
		}
		const kinds = expect.arrayContaining([
			{ kind: "frost", sound: undefined, urgency: "quiet" },
			{ kind: "leaks", sound: "drip", urgency: "urgent" },
			{ kind: "notes", sound: undefined, urgency: undefined },
		]);
		yield* outcomes([
			["Android", () => noticed("alice's Android"), kinds],
			["iPhone", () => noticed("alice's iPhone"), kinds],
		]);
	},
);

push.it(
	"what alice wants without a sound comes silently to her iPhone, and rings on her Android, whose own settings decide, and for bob",
	[],
	function* ({ deliver, received, register, send, silences }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		yield* register("bob", "bob's iPhone");
		yield* silences("alice", "notes");
		yield* send("alice", REMINDER);
		yield* send("bob", REMINDER);
		yield* deliver();

		function silent(phone: string) {
			return Effect.map(received(phone), (pushes) => pushes.map((shown) => shown.silent));
		}
		yield* outcomes([
			["alice's Android", () => silent("alice's Android"), [undefined]],
			["alice's iPhone", () => silent("alice's iPhone"), [true]],
			["bob's iPhone", () => silent("bob's iPhone"), [undefined]],
		]);
	},
);
