import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { diaryOnEffectUi } from "#test/diaryStory.ts";

const USES = "/uses";
const PHOTO = "Photo (optional)";

diaryOnEffectUi.it(
	"an item sends its photo only when bob changed it: not when he left it alone or took his choice back, and null when he removed it",
	[],
	function* ({ chooses, opens, presses, sent }) {
		yield* opens("bob", USES);
		yield* presses("Save item");
		yield* chooses(1, { button: "Choose another photo", group: PHOTO });
		yield* presses("Remove the photo");
		yield* presses("Save item");
		yield* chooses(1, { button: "Choose another photo", group: PHOTO });
		yield* presses("Save item");
		yield* presses("Remove the photo");
		yield* presses("Save item");

		yield* outcomes([
			[
				"sent",
				() => sent(),
				[
					["items.change", { id: "1", title: "Dune" }],
					["items.change", { id: "1", title: "Dune" }],
					["items.change", { id: "1", photoId: "a photo", title: "Dune" }],
					["items.change", { id: "1", photoId: null, title: "Dune" }],
				],
			],
		]);
	},
);

diaryOnEffectUi.it("a message may be a photo without words, and takes one photo", [], function* ({ chooses, isOff, opens, presses, sent }) {
	yield* opens("bob", USES);
	yield* chooses(1, { button: "Add photo" });
	const another = isOff("Add photo");
	yield* presses("Send");

	yield* outcomes([
		["another photo is refused", another, true],
		["sent", () => sent(), [["messages.send", { body: "", photoId: "a photo" }]]],
	]);
});

diaryOnEffectUi.it("one of three poses is enough, and none is not", [], function* ({ chooses, opens, presses, sent }) {
	yield* opens("bob", USES);
	yield* presses("Save photos");
	const none = sent();
	yield* chooses(1, { button: "Add a photo", group: "Side (optional)" });
	yield* presses("Save photos");

	yield* outcomes([
		["none", none, []],
		["sent", () => sent(), [["bodyPhotos.add", { photos: { side: "a photo" } }]]],
	]);
});

diaryOnEffectUi.it(
	"the photo of an evening is saved at once; closing the picker says nothing, and the dialog closes after another photo",
	[],
	function* ({ chooses, dialogCloses, opens, presses, sent }) {
		yield* opens("bob", USES);
		yield* chooses(0, { button: "Add a photo", group: "Alien" });
		const afterClosing = sent();
		yield* chooses(1, { button: "Add a photo", group: "Alien" });
		yield* presses("Change photo");
		yield* chooses(1, { button: "Choose another photo" });

		yield* outcomes([
			["after he closed the picker", afterClosing, []],
			["the dialog closes", () => dialogCloses(), true],
			[
				"sent",
				() => sent(),
				[
					["verdicts.setEveningPhoto", { itemId: "Alien", photoId: "a photo" }],
					["verdicts.setEveningPhoto", { itemId: "Dune", photoId: "a photo" }],
				],
			],
		]);
	},
);

diaryOnEffectUi.it(
	"two photos in two steps are read together after bob agreed; he sees both, and when they were not read he needs no new ones",
	[],
	function* ({ chooses, failsOnce, opens, pictures, presses, sent }) {
		yield* opens("bob", USES);
		yield* presses("Photograph the front");
		yield* presses("Allow");
		yield* chooses(1, { button: "Photograph the front" });
		yield* failsOnce("labels.read");
		yield* chooses(1, { button: "Photograph the nutrition table" });
		const shown = pictures();
		yield* presses("Read it again");

		const read = ["labels.read", { front: "a photo", nutrition: "a photo" }];
		yield* outcomes([
			["what he sees", shown, ["Front of the pack", "Nutrition table"]],
			["sent", () => sent(), [["assistant.allow", {}], read, read]],
		]);
	},
);
