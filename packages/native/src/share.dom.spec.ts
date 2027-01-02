import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, installedWithFiles, onTheWeb, phoneParts } from "#test/parts/story.tsx";

phoneParts.it("on Android, Share opens the phone's own sheet with the text and the link", [installed("Android")], function* ({ click, shared }) {
	yield* click("Share note");

	yield* outcomes([["shared", () => shared(), ["Buy milk\nhttps://notes.example.com/notes/1"]]]);
});

phoneParts.it(
	"an Android build from before the sheet says that it cannot share",
	[installed("Android", { hasShareSheet: false })],
	function* ({ canShare }) {
		yield* outcomes([["offers Share", () => canShare(), false]]);
	},
);

phoneParts.it("in a browser, a person who closes the share sheet reads of no failure", [onTheWeb("closes")], function* ({ click, shareProblem }) {
	yield* click("Share note");

	yield* outcomes([["problem", () => shareProblem(), ""]]);
});

for (const system of ["Android", "iOS"] as const) {
	phoneParts.it(`on ${system}, a download opens the phone's sheet with the file`, [installedWithFiles(system)], function* ({ click, shared }) {
		yield* click("Save notes");

		yield* outcomes([["shared", () => shared(), ["notes.csv: Buy milk"]]]);
	});
}
