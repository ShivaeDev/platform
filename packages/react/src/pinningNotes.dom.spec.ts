import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const notes = has("alice", note("Buy milk"), note("Call mum"));
const CONFLICT = "Somebody else is changing this note.";

notesApp.it(
	"a switch shows what she chose at once and is free again, with her still on it, when the list does too",
	[notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("pin");
		yield* alice.switches("Pin Buy milk");
		expect(yield* alice.switchesInFull()).toStrictEqual(["Pin Buy milk: on, waiting", "Pin Call mum: off"]);

		yield* theServer.holdsNext("list");
		yield* theServer.letsGo("pin");
		expect(yield* alice.switchesInFull()).toStrictEqual(["Pin Buy milk: on, waiting", "Pin Call mum: off"]);

		yield* theServer.letsGo("list");
		yield* outcomes([
			["focus", () => alice.focus(), "Pin Buy milk"],
			["switches", () => alice.switchesInFull(), ["Pin Buy milk: on", "Pin Call mum: off"]],
		]);
	},
);

notesApp.it(
	"a refused switch goes back and says why, while another one waits for its own answer",
	[notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("pin");
		yield* alice.switches("Pin Buy milk");
		yield* theServer.fails("pin", "Conflict");

		yield* alice.switches("Pin Call mum");

		yield* outcomes([
			["switches", () => alice.switchesInFull(), ["Pin Buy milk: on, waiting", "Pin Call mum: off"]],
			["notices", () => alice.notices(), [CONFLICT]],
		]);
	},
);

notesApp.it(
	"a button that turned into its opposite meanwhile waits for the first answer, and each refusal is worded as what she pressed",
	[notes, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.holdsNext("pin");
		yield* alice.presses("Pin");
		yield* alicesPhone.pins(1);
		expect(yield* alice.disabledButtons()).toStrictEqual(["Unpin"]);

		yield* theServer.fails("pin", "NoteLocked");
		yield* theServer.letsGo("pin");
		yield* outcomes([
			["disabled", () => alice.disabledButtons(), []],
			["notices", () => alice.notices(), ["Pin: This note is locked."]],
		]);

		yield* theServer.fails("pin", "NoteLocked");
		yield* alice.presses("Unpin");
		expect(yield* alice.notices()).toStrictEqual(["Pin: This note is locked.", "Unpin: This note is locked."]);
	},
);

notesApp.it(
	"a pin that still waits belongs to the note she pinned, and the next note she opens can be pinned meanwhile",
	[notes, opens("alice", "/notes/1")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("pin");
		yield* alice.presses("Pin");
		expect(yield* alice.disabledButtons()).toStrictEqual(["Pin"]);

		yield* alice.follows("Next note");
		yield* alice.lingers();
		yield* outcomes([
			["page", () => alice.page(), "Call mum"],
			["disabled", () => alice.disabledButtons(), []],
		]);
	},
);

notesApp.it(
	"two notes she deletes one after the other each tell her when they are gone, whichever goes first",
	[notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Buy milk");
		yield* alice.presses("Delete Call mum");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Call mum"]);

		yield* theServer.letsGo("remove");

		expect(yield* alice.notices()).toStrictEqual(["Deleted Call mum", "Deleted Buy milk"]);
	},
);

notesApp.it(
	"a note that could not be deleted keeps its notice while others are gone, until Try again deletes it",
	[has("alice", note("Buy milk"), note("Call mum"), note("Pay rent")), opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Call mum");
		yield* theServer.stopsAnswering("remove");
		yield* alice.presses("Delete Buy milk");

		yield* theServer.letsGo("remove");

		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home", "Pay rent in Home"]],
			["notices", () => alice.notices(), ["Your notes are out of reach. Try again in a minute.", "Deleted Call mum"]],
		]);

		yield* theServer.answersAgain();
		yield* alice.presses("Delete Pay rent");
		expect(yield* alice.notices()).toStrictEqual(["Your notes are out of reach. Try again in a minute.", "Deleted Call mum", "Deleted Pay rent"]);

		yield* alice.presses("Try again");
		yield* outcomes([
			["list", () => alice.list(), []],
			["notices", () => alice.notices(), ["Deleted Call mum", "Deleted Pay rent", "Deleted Buy milk"]],
		]);
	},
);
