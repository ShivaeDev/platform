import { specHelpers } from "#rules/stories/specHelpers.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WRITING = {
	content: `import fs, { existsSync, mkdtempSync, promises, readFileSync, writeFileSync as write } from "node:fs";
import * as files from "fs/promises";
import { writeFileSync } from "./disk.ts";
const root = mkdtempSync("cart"); // reported
write("a.json", "{}"); // reported
fs.mkdirSync(root, { recursive: true }); // reported
await fs.promises.appendFile("c.txt", "x"); // reported
await promises.symlink("a", "b"); // reported
await files.cp("a", "b"); // reported
readFileSync("a.json");
existsSync("a.json");
writeFileSync("a.json");
`,
	path: "src/cart/cart.unit.test.ts",
};

ruleStory.it(
	"tests/spec-helpers reports every way a test writes a fixture file with node:fs, and accepts reads, other modules, source and test-support",
	[
		repositoryHas(
			WRITING,
			{ content: WRITING.content, path: "src/cart/cart.ts" },
			{ content: WRITING.content, path: "src/test-support/cart.ts" },
			{ content: "export function writeFileSync() {}", path: "src/cart/disk.ts" },
		),
	],
	function* ({ check, locations, messages }) {
		yield* check(specHelpers);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(WRITING)));
		yield* assertThat(new Set(yield* messages()), (actual) =>
			actual.toEqual(
				new Set(["Writes a fixture file in a test. Name what the file stands for as a trait of the story kit in test-support/, and write it there."]),
			),
		);
	},
);
