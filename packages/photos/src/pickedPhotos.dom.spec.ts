import { Effect } from "effect";
import { samplePhoto } from "@shivaedev/test-kits/photos/sample.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { diaryStory } from "#test/diaryStory.ts";

const LOST = "Could not reach the server. Check your connection and try again.";

diaryStory.it(
	"when the connection drops after the first of bob's two photos, he cannot save without the second, presses Try again and both are in his entry",
	[],
	function* ({ chooses, connectionReturns, entries, losesConnectionAfter, opens, presses, problem, storedPhotos, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* losesConnectionAfter(1);
		yield* chooses(2);
		const told = problem();
		yield* presses("Save");
		const early = yield* entries();
		yield* connectionReturns();
		yield* presses("Try again with photo 2");
		yield* presses("Save");

		yield* outcomes([
			["what he reads", told, LOST],
			["the entries without the second", early, { pictures: 0, words: "" }],
			["stored", () => storedPhotos(), 2],
			["the entry", () => entries(), { pictures: 2, words: "Lake" }],
		]);
	},
);

diaryStory.it(
	"what bob wrote and the photo he chose with it wait for him after he closed the app, until they are saved; the photo that he removed does not",
	[],
	function* ({ chooses, draft, entries, opens, presses, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* chooses(2);
		yield* presses("Remove photo 1");
		yield* opens("bob");
		const waited = draft();
		yield* presses("Save");
		const saved = draft();
		yield* opens("bob");

		yield* outcomes([
			["after he closed the app", waited, { photos: 1, title: "Lake" }],
			["the entry", () => entries(), { pictures: 1, words: "Lake" }],
			["after it was saved", saved, { photos: 0, title: "" }],
		]);
	},
);

diaryStory.it(
	"when bob saves while his photo is on its way, the entry waits for it and is saved by itself",
	[],
	function* ({ entries, opens, savesWhilePhotoIsOnItsWay, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		const button = yield* savesWhilePhotoIsOnItsWay();
		yield* outcomes([
			["the busy button", button, "Save"],
			["the entry", () => entries(), { pictures: 1, words: "Lake" }],
		]);
	},
);

diaryStory.it(
	"a photo that could not be sent waits on the device and is sent when bob opens the app again",
	[],
	function* ({ chooses, connectionReturns, entries, losesConnectionAfter, opens, presses, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* losesConnectionAfter(0);
		yield* chooses(1);
		yield* connectionReturns();
		yield* opens("bob");
		yield* presses("Save");
		yield* outcomes([["the entry", () => entries(), { pictures: 1, words: "Lake" }]]);
	},
);

diaryStory.it(
	"a photo that bob took with a button is kept for a second try while the connection is away",
	[],
	function* ({ chooses, connectionReturns, entries, losesConnectionAfter, opens, presses, storedPhotos }) {
		yield* opens("bob");
		yield* losesConnectionAfter(0);
		yield* chooses(1, { button: "Add a photo of today" });
		yield* connectionReturns();
		yield* presses("Try again");
		yield* outcomes([
			["the entries", () => entries(), { pictures: 1, words: "Today" }],
			["stored", () => storedPhotos(), 1],
		]);
	},
);

diaryStory.it(
	"when bob presses the button again instead of Try again, he is asked for a photo again, and closing the picker sends nothing",
	[],
	function* ({ chooses, connectionReturns, entries, losesConnectionAfter, opens }) {
		yield* opens("bob");
		yield* losesConnectionAfter(0);
		yield* chooses(1, { button: "Add a photo of today" });
		yield* connectionReturns();
		yield* chooses(0, { button: "Add a photo of today" });
		yield* outcomes([["the entries", () => entries(), { pictures: 0, words: "" }]]);
	},
);

diaryStory.it(
	"a photo that bob removes while his phone still makes it small does not stay on the device",
	[],
	function* ({ chooses, connectionReturns, losesConnectionAfter, opens, photosOnDevice, presses, removesWhileItIsMadeSmall, storedPhotos }) {
		yield* opens("bob");
		yield* losesConnectionAfter(0);
		yield* chooses(1);
		const waiting = yield* photosOnDevice();
		yield* presses("Remove photo 1");
		yield* connectionReturns();
		yield* removesWhileItIsMadeSmall();
		yield* chooses(1);
		yield* outcomes([
			["on the device while it waits", waiting, 1],
			["on the device once another one has arrived", () => photosOnDevice(), 0],
			["on the server", () => storedPhotos(), 1],
		]);
	},
);

diaryStory.it(
	"when bob left the page before his photo was made small, it goes with his entry after Back",
	[],
	function* ({ entries, leavesAndReturnsWhileItIsMadeSmall, opens, presses }) {
		yield* opens("bob");
		yield* leavesAndReturnsWhileItIsMadeSmall();
		yield* presses("Save");
		yield* outcomes([["the entry", () => entries(), { pictures: 1, words: "" }]]);
	},
);

diaryStory.it(
	"bob, who hears his page, is told when a photo has arrived and which one has not, and his focus stays beside a button that goes away",
	[],
	function* ({ chooses, connectionReturns, focused, losesConnectionAfter, opens, presses, told }) {
		yield* opens("bob");
		yield* losesConnectionAfter(1);
		yield* chooses(2);
		const failed = told("Photos");
		yield* connectionReturns();
		yield* presses("Try again with photo 2");
		const retried = [told("Photos"), yield* focused()];
		yield* presses("Remove photo 1");
		const removed = yield* focused();
		yield* presses("Remove photo 1");

		yield* outcomes([
			["one did not arrive", failed, `Photo 2: ${LOST}`],
			["after the second try", retried, ["Photos have arrived", "Add photos"]],
			["after he removed one of two", removed, "Remove photo 1"],
			["after he removed the last", () => focused(), "Add photos"],
		]);
	},
);

diaryStory.it("a photo that bob takes with a button is saved at once", [], function* ({ chooses, entries, opens }) {
	yield* opens("bob");
	yield* chooses(1, { button: "Add a photo of today" });
	yield* outcomes([["the entries", () => entries(), { pictures: 1, words: "Today" }]]);
});

diaryStory.it(
	"a photo that bob put into two entries shows in both, and his page asks for it once",
	[],
	function* ({ adds, entries, loads, opens, writes }) {
		const id = yield* adds("bob", samplePhoto);
		yield* writes("bob", "Hill", { photos: [id] });
		yield* writes("bob", "Lake", { photos: [id] });
		yield* opens("bob");

		yield* outcomes([
			["pictures", () => Effect.map(entries(), ({ pictures }) => pictures), 2],
			["asked for", () => loads(), 1],
		]);
	},
);

diaryStory.it(
	"where bob is asked before he takes a photo, the question that stays open tells alone that it did not arrive",
	[],
	function* ({ chooses, losesConnectionAfter, opens, presses, timesTold }) {
		yield* opens("bob");
		yield* losesConnectionAfter(0);
		yield* presses("Show a photo to all");
		yield* chooses(1, { button: "Go on" });
		yield* outcomes([["how often he reads it", () => timesTold(LOST), 1]]);
	},
);

diaryStory.it(
	"the photo that bob chose is there with its text when he leaves the form and comes back, and a save that ends while he is away takes it along",
	[],
	function* ({ chooses, draft, entries, opens, presses, startsToSave, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* chooses(1);
		yield* presses("Leave the form");
		yield* presses("Write");
		const waited = draft();
		yield* startsToSave();
		yield* presses("Leave the form");
		yield* presses("Write");

		yield* outcomes([
			["when he came back", waited, { photos: 1, title: "Lake" }],
			["the entry", () => entries(), { pictures: 1, words: "Lake" }],
			["after it was saved", () => draft(), { photos: 0, title: "" }],
		]);
	},
);

diaryStory.it(
	"a photo that bob chose and did not save is not there for ada on the same browser, nor for him once she has been there",
	[],
	function* ({ chooses, draft, opens }) {
		yield* opens("bob");
		yield* chooses(1);
		yield* opens("ada");
		const hers = draft();
		yield* opens("bob");

		yield* outcomes([
			["ada", hers, { photos: 0, title: "" }],
			["bob", () => draft(), { photos: 0, title: "" }],
		]);
	},
);
