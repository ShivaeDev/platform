import { expect } from "vitest";
import { application } from "#test/application.ts";
import { templateManifest } from "#test/templateManifest.ts";
import { templateHolds } from "#test/traits.ts";

const shipped = {
	".env.example": "example",
	"app.ts": "export const app = true;\n",
	"docs/AGENTS.md": "nested guidance",
	"docs/README.md": "nested readme",
	"src/generated/README.md": "Written by `pnpm generate`.\n",
};
const keptBack = [
	".agents/skill.md",
	".browser-check/1.png",
	".claude/settings.json",
	".env",
	".env.local",
	".env.production",
	".git/config",
	"AGENTS.md",
	"CLAUDE.md",
	"README.md",
	"coverage/lcov.info",
	"dist/app.js",
	"node_modules/effect/index.js",
	"pnpm-lock.yaml",
	"src/generated/modules/notes/Notes.ts",
	"src/platform-stories/release.spec.ts",
	"test-results/tests.json",
];

application.it(
	"packing leaves out .env files, local output, agent folders, generated code, Platform's own stories and the starter's root guides, and keeps .env.example, nested guides and the note in src/generated",
	[templateHolds({ ...shipped, ...Object.fromEntries(keptBack.map((path) => [path, "private"])) })],
	function* ({ pack, packedFiles }) {
		yield* pack();

		expect(yield* packedFiles()).toStrictEqual(shipped);
	},
);

application.it(
	"packing refuses a workspace dependency without an exact published version, and once that is there a migration without a number, and names the file each time",
	[
		templateHolds({
			"package.json": templateManifest({ "@shivaedev/platform": "workspace:*" }),
			"pnpm-workspace.copy.yaml": "catalog:\n  effect: 4.0.6\n",
			"published-versions.json": JSON.stringify({}),
			"src/server/migrations/create-labels.ts": "export default {};",
		}),
	],
	function* ({ pack, publishedVersions }) {
		expect(yield* pack()).toBe(
			"refused: Failed to prepare template file package.json: @shivaedev/platform: name an exact published version in published-versions.json",
		);

		yield* publishedVersions({ "@shivaedev/platform": "0.6.1" });

		expect(yield* pack()).toBe("refused: Invalid migration filename: src/server/migrations/create-labels.ts");
	},
);
