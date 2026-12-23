import { expect } from "@effect/vitest";
import { ascii } from "#rules/files/ascii.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

ruleStory.it(
	"ASCII reports each selected non-ASCII line and leaves other text alone",
	[
		repositoryHas(
			{ content: "\uFEFFCaptain\nPlain text\t123 \\u00e9\r\nCaf\u00e9\n\u{1F680}\narrow \u2192\n", path: "docs/guide.txt" },
			{ content: "Caf\u00e9", path: "docs/other.md" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(ascii, { files: ["docs/**/*.txt"] });

		expect(findings).toStrictEqual(
			[1, 3, 4, 5].map((line) => ({
				file: "docs/guide.txt",
				line,
				message: "This file is ASCII-only. Replace non-ASCII characters with ASCII text or escapes.",
			})),
		);
	},
);

ruleStory.it(
	"ASCII reports configured characters while arrows and accented letters pass",
	[repositoryHas({ content: "Caf\u00e9 \u2192 ok\ncurly \u201Cquote\u201D and hidden\u200B\n", path: "docs/guide.txt" })],
	function* ({ check }) {
		const findings = yield* check(ascii, {
			files: ["docs/**/*.txt"],
			forbidden: [
				{ codePoint: 0x20_1c, replacement: '"' },
				{ codePoint: 0x20_1d, replacement: '"' },
				{ range: [0x20_0b, 0x20_0b], replacement: "" },
			],
		});

		expect(findings.map(({ file, line, message }) => ({ file, line, message }))).toStrictEqual([
			{ file: "docs/guide.txt", line: 2, message: "U+201C is forbidden." },
			{ file: "docs/guide.txt", line: 2, message: "U+201D is forbidden." },
			{ file: "docs/guide.txt", line: 2, message: "U+200B is forbidden." },
		]);
	},
);
