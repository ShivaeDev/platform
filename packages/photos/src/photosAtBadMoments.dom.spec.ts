import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { diaryOnEffectUi } from "#test/diaryStory.ts";

const LOST = "This photo is no longer there. Remove it and add it again.";

diaryOnEffectUi.it(
	"when bob closed the app before his photo was made small, his page says that it is gone, and without it his entry is saved",
	[],
	function* ({ closesWhileItIsMadeSmall, entries, notices, opens, presses, problem, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* closesWhileItIsMadeSmall();
		yield* opens("bob");
		const told = problem();
		yield* presses("Save");
		const refused = notices();
		yield* presses("Remove photo 1");
		yield* presses("Save");

		yield* outcomes([
			["below the photo", told, LOST],
			["after Save", refused[0], LOST],
			["the entry", () => entries(), { pictures: 0, words: "Lake" }],
		]);
	},
);

diaryOnEffectUi.it(
	"bob writes at an entry for nine days, longer than the server keeps its photo, and his page says that the photo is gone",
	[],
	function* ({ chooses, daysPass, draft, opens, problem, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* chooses(1);
		yield* daysPass(5);
		yield* titles("Lake at noon");
		yield* daysPass(4);
		yield* opens("bob");

		yield* outcomes([
			["his text", () => draft().title, "Lake at noon"],
			["below the photo", () => problem(), LOST],
		]);
	},
);

diaryOnEffectUi.it(
	"when bob removes the photo that his entry waits for, he is told why it was not saved, and saves it without the photo",
	[],
	function* ({ entries, notices, opens, presses, removesWhileItsEntryWaits, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* removesWhileItsEntryWaits();
		const [told] = notices();
		const early = yield* entries();
		yield* presses("Save");

		yield* outcomes([
			["what he reads", told, "You removed a photo before it was sent. Save again."],
			["the entries before", early, { pictures: 0, words: "" }],
			["the entry", () => entries(), { pictures: 0, words: "Lake" }],
		]);
	},
);

diaryOnEffectUi.it("bob presses Try again, leaves the page and comes back: his photo has arrived", [], function* (page) {
	yield* page.opens("bob");
	yield* page.losesConnectionAfter(0);
	yield* page.chooses(1);
	yield* page.connectionReturns();
	yield* page.leavesDuringRetry();
	yield* outcomes([["what a screen reader says", () => page.told("Photos"), "Photos have arrived"]]);
});

diaryOnEffectUi.it("a dialog closes while the photo in it is on its way", [], function* ({ closesSheetWhilePhotoIsOnItsWay, opens }) {
	yield* opens("bob", "/uses");
	yield* outcomes([["it is gone", () => closesSheetWhilePhotoIsOnItsWay(), true]]);
});

diaryOnEffectUi.it("a photo whose bytes were read as bob signed out does not stay on the device", [], function* (page) {
	yield* page.opens("bob");
	yield* page.signsOutWhileBytesAreRead();
	yield* outcomes([["on the device", () => page.photosOnDevice(), 0]]);
});

diaryOnEffectUi.it("a guest is told that photos need an account", [], function* ({ chooses, opensAsGuest, problem }) {
	yield* opensAsGuest();
	yield* chooses(1);
	yield* outcomes([["what they read", () => problem(), "Create an account to add photos."]]);
});
