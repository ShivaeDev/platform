import { expect } from "@effect/vitest";
import { distinctCase } from "#rules/files/distinctCase.ts";
import { checkoutLists, listedCheckout } from "#test/listedCheckout.ts";
import { assertThat } from "#testing/assertThat.ts";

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
				{ file: "docs/README.md", message: expect.stringContaining('"README.md" and "readme.md" differ only by case') },
				{ file: "docs/readme.md", message: expect.stringContaining('"readme.md" and "README.md" differ only by case') },
				{ file: "src/Dialog", message: expect.stringContaining('"Dialog" and "dialog" differ only by case') },
				{ file: "src/dialog", message: expect.stringContaining('"dialog" and "Dialog" differ only by case') },
				{
					file: "src/react/ReadingHistory.tsx",
					message:
						'"ReadingHistory.tsx" and "readingHistory.ts" differ only by case, in their names or in the files they build to, so they are one path on a case-insensitive filesystem such as macOS or Windows. Rename one of them.',
				},
				{ file: "src/react/readingHistory.ts", message: expect.stringContaining('"readingHistory.ts" and "ReadingHistory.tsx" differ only by case') },
			]),
		);
	},
);
