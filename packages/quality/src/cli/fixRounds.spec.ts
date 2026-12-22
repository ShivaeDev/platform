import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { fixPassWrites, fixRounds, formatPassRestores, repositoryHas } from "#test/fixRounds.ts";

const GUIDE = { content: "# Guide\n\n-   item\n", path: "README.md" };
const LOGO = { content: "\u0089PNG\r\n\u001a\n\u0000\u0000\u0000\rIHDR", path: "assets/logo.png" };
const STILL = { content: "export const still = 1;\n", path: "src/still.ts" };
const IGNORED = { content: "export const out = 1;\n", path: "dist/out.js" };
const STOPPED = "Biome still rewrote files after 5 rounds, so quality fix stopped.";
const REPAIR = "Two fixes probably undo each other there. Repair the conflicting code by hand so both checks pass.";

fixRounds.it(
	"a fix whose passes undo each other stops after five rounds and names the text each pass changed, but no binary and no file that stayed the same",
	[
		repositoryHas(GUIDE, LOGO, STILL),
		fixPassWrites({ ...GUIDE, content: "# Guide\n\n- item\n" }, { ...LOGO, content: `${LOGO.content}2` }),
		formatPassRestores(GUIDE, LOGO),
	],
	function* ({ failure, fixes }) {
		yield* fixes();

		yield* outcomes([
			[
				"failure",
				() => failure(),
				[
					`${STOPPED} These ranges changed in the last round (before each pass):`,
					"  README.md:3:3-3:3 (with the format pass)",
					"  README.md:3:3-3:5 (with fixes)",
					REPAIR,
				].join("\n"),
			],
		]);
	},
);

fixRounds.it(
	"a fix that never settles on a file Git ignores says how to find the file",
	[
		repositoryHas({ content: "dist/\n", path: ".gitignore" }, IGNORED),
		fixPassWrites({ ...IGNORED, content: "export const out = 2;\n" }),
		formatPassRestores(IGNORED),
	],
	function* ({ failure, fixes }) {
		yield* fixes();

		yield* outcomes([
			[
				"failure",
				() => failure(),
				[
					`${STOPPED} The files it changed in the last round are ones quality fix does not read, such as files .gitignore lists.`,
					"Run `biome check --write --unsafe --verbose` to name them.",
					REPAIR,
				].join("\n"),
			],
		]);
	},
);
