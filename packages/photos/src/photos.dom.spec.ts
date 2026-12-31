import { Effect } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { expect } from "vitest";
import { samplePhoto } from "@shivaedev/test-kits/photos/sample.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { diaryStory, membersDiary } from "#test/diaryStory.ts";
import { gradientWithExif } from "#test/withExif.ts";

const HIDDEN = "refused with 404";

diaryStory.it(
	"bob's photo loses the place where he took it, and only he and ada, to whom he shows the entry, ever see it",
	[],
	function* ({ adds, sees, writes }) {
		const id = yield* adds("bob", gradientWithExif());
		const early = yield* sees("ada", id);
		yield* writes("bob", "Lake", { photos: [id], shownTo: "ada" });

		yield* outcomes([
			["ada before he saves the entry", early, HIDDEN],
			["ada", () => sees("ada", id), samplePhoto],
			["bob", () => sees("bob", id), samplePhoto],
			["carol, who may delete accounts", () => sees("carol", id), HIDDEN],
			["a stranger", () => sees("a stranger", id), HIDDEN],
		]);
	},
);

diaryStory.it("a stranger sees bob's photo once he shows its entry to everybody", [], function* ({ adds, sees, writes }) {
	const id = yield* adds("bob", samplePhoto);
	const early = yield* sees("a stranger", id);
	yield* writes("bob", "Lake", { photos: [id], shownTo: "everybody" });

	yield* outcomes([
		["before he saves the entry", early, HIDDEN],
		["after", () => sees("a stranger", id), samplePhoto],
	]);
});

diaryStory.it(
	"the link to an entry shows its photo in a chat when bob shows the entry to everybody, and not when he shows it to ada",
	[],
	function* ({ adds, chatShows, writes }) {
		yield* writes("bob", "Lake", { photos: [yield* adds("bob", samplePhoto)], shownTo: "everybody" });
		yield* writes("bob", "Hill", { photos: [yield* adds("bob", samplePhoto)], shownTo: "ada" });

		yield* outcomes([
			["everybody's", () => chatShows("Lake"), samplePhoto],
			["ada's", () => chatShows("Hill"), HIDDEN],
		]);
	},
);

membersDiary.it(
	"where everybody who is signed in may see every photo, and none is for everybody, carol sees bob's and a stranger does not",
	[],
	function* ({ adds, sees, writes }) {
		const id = yield* adds("bob", samplePhoto);
		yield* writes("bob", "Lake", { photos: [id] });

		yield* outcomes([
			["carol", () => sees("carol", id), samplePhoto],
			["a stranger", () => sees("a stranger", id), HIDDEN],
		]);
	},
);

diaryStory.it("ada, who knows the address of bob's photo, cannot put it into an entry of her own", [], function* ({ adds, sees, writes }) {
	const id = yield* adds("bob", samplePhoto);
	yield* writes("bob", "Lake", { photos: [id] });

	yield* outcomes([
		["her entry", yield* writes("ada", "Mine", { photos: [id], shownTo: "ada" }), "failed with not found"],
		["the photo", () => sees("ada", id), HIDDEN],
	]);
});

diaryStory.it(
	"a photo goes within the hour when bob tears out its entry, and after eight days when he never saved one; the photo of an entry stays",
	[],
	function* ({ adds, eightDaysPass, hourPasses, sees, tears, writes }) {
		const kept = yield* adds("bob", samplePhoto);
		const torn = yield* adds("bob", samplePhoto);
		const forgotten = yield* adds("bob", samplePhoto);
		yield* writes("bob", "Lake", { photos: [kept] });
		yield* writes("bob", "Hill", { photos: [torn] });
		yield* tears("bob", "Hill");
		yield* hourPasses();
		yield* outcomes([
			["the torn entry's", () => sees("bob", torn), HIDDEN],
			["the one he may still be writing about", () => sees("bob", forgotten), samplePhoto],
		]);

		yield* eightDaysPass();
		yield* outcomes([
			["the one that he never used", () => sees("bob", forgotten), HIDDEN],
			["the entry's", () => sees("bob", kept), samplePhoto],
		]);
	},
);

diaryStory.it("a file that is no photo and one of five megabytes are refused, and nothing of them is kept", [], function* ({ adds, storedPhotos }) {
	yield* outcomes([
		["no photo", yield* adds("bob", new TextEncoder().encode("<script>")), "refused with 400"],
		["five megabytes", yield* adds("bob", new Uint8Array(5 * 1024 * 1024)), "refused with 413"],
		["stored", () => storedPhotos(), 0],
	]);
});

diaryStory.it("a guest, who needs no account, cannot add a photo", [], function* ({ guestAdds, storedPhotos }) {
	yield* outcomes([
		["the photo", yield* guestAdds(samplePhoto), 403],
		["stored", () => storedPhotos(), 0],
	]);
});

diaryStory.it(
	"300 photos come in from one address, no matter how many accounts share it, and then 12 more each hour",
	[],
	function* ({ addsPhotos, dayPasses, hourPasses }) {
		yield* outcomes([
			["ada's", yield* addsPhotos("ada", samplePhoto, 101), 100],
			["bob's", yield* addsPhotos("bob", samplePhoto, 100), 100],
			["carol's", yield* addsPhotos("carol", samplePhoto, 100), 100],
		]);
		yield* hourPasses();
		const nextHour = yield* addsPhotos("ada", samplePhoto, 20);
		yield* dayPasses();

		yield* outcomes([
			["ada's in the next hour", nextHour, 12],
			["ada's on the next day", () => addsPhotos("ada", samplePhoto, 101), 100],
		]);
	},
);

diaryStory.it(
	"bob finds his photo in the copy of his data, and it goes with his account",
	[],
	function* ({ adds, copyOf, deletesAccount, storedPhotos, writes }) {
		yield* writes("bob", "Lake", { photos: [yield* adds("bob", samplePhoto)], shownTo: "ada" });
		const copy = yield* copyOf("bob");
		yield* deletesAccount("bob");

		yield* outcomes([
			["the copy of his data", copy, expect.stringContaining(Base64.encode(samplePhoto))],
			["photos kept", () => storedPhotos(), 0],
		]);
	},
);

diaryStory.it(
	"when the connection drops after the first of bob's two photos, he presses Save again and both are in his entry once",
	[],
	function* ({ chooses, connectionReturns, entries, losesConnectionAfter, opens, presses, problem, storedPhotos, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* chooses(2);
		yield* losesConnectionAfter(1);
		yield* presses("Save");
		const told = problem();
		yield* connectionReturns();
		yield* presses("Save");

		yield* outcomes([
			["what he reads", told, "Could not reach the server. Check your connection and try again."],
			["stored", () => storedPhotos(), 2],
			["the entry", () => entries(), { pictures: 2, words: "Lake" }],
		]);
	},
);

diaryStory.it(
	"what bob wrote and the photo he chose with it wait for him after he closed the app, until they are saved; the photo that he removed does not",
	[],
	function* ({ chooses, draft, entries, losesConnectionAfter, connectionReturns, opens, presses, titles }) {
		yield* opens("bob");
		yield* titles("Lake");
		yield* chooses(2);
		yield* presses("Remove number 1");
		yield* losesConnectionAfter(0);
		yield* presses("Save");
		yield* opens("bob");
		const waited = draft();
		yield* connectionReturns();
		yield* presses("Save");
		yield* opens("bob");

		yield* outcomes([
			["after he closed the app", waited, { photos: 1, title: "Lake" }],
			["the entry", () => entries(), { pictures: 1, words: "Lake" }],
			["after it was saved", () => draft(), { photos: 0, title: "" }],
		]);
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
