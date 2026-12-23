import { distinctCase } from "#rules/files/distinctCase.ts";
import { checkoutLists, listedCheckout } from "#test/listedCheckout.ts";
import { assertThat } from "#testing/assertThat.ts";

function message(file: string, other: string) {
	return `"${file}" and "${other}" differ only by case, in their names or in the files they build to, so they are one path on a case-insensitive filesystem such as macOS or Windows. Rename one of them.`;
}

listedCheckout.it(
	"files/distinct-case reports the files and folders of which a Mac or Windows build keeps only one",
	[
		checkoutLists(
			"docs/README.md",
			"docs/readme.md",
			"lib/Item.tsx",
			"src/Dialog/parts.ts",
			"src/dialog/parts.ts",
			"src/Dialog/title.ts",
			"src/Item.tsx",
			"src/Panel/Panel.tsx",
			"src/panel.css",
			"src/react/ReadingHistory.tsx",
			"src/react/readingHistory.ts",
			"src/Worker.mts",
			"src/worker.ts",
		),
	],
	function* ({ check }) {
		const findings = yield* check(distinctCase);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{ file: "docs/README.md", message: message("README.md", "readme.md") },
				{ file: "docs/readme.md", message: message("readme.md", "README.md") },
				{ file: "src/Dialog", message: message("Dialog", "dialog") },
				{ file: "src/dialog", message: message("dialog", "Dialog") },
				{ file: "src/react/ReadingHistory.tsx", message: message("ReadingHistory.tsx", "readingHistory.ts") },
				{ file: "src/react/readingHistory.ts", message: message("readingHistory.ts", "ReadingHistory.tsx") },
			]),
		);
	},
);
