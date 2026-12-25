import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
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
