import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rejectionTagsOf } from "#test/generatedText.ts";
import { generator } from "#test/generator.ts";
import { shelvesProject } from "#test/shelvesProject.ts";

const SHELVES = "src/generated/modules/shelves/shelves.ts";

generator.it(
	"operations that build a repository as they read generate, an encrypted model's included, and their wire declares none of the repository build errors as rejections",
	[shelvesProject()],
	function* ({ generatedFile, generates }) {
		yield* outcomes([
			["generate", () => generates(), { files: { [SHELVES]: "written" }, problems: [], result: "succeeded" }],
			["count's rejections", () => generatedFile(SHELVES).pipe(Effect.map((text) => rejectionTagsOf(text, "count"))), []],
			["locks' rejections", () => generatedFile(SHELVES).pipe(Effect.map((text) => rejectionTagsOf(text, "locks"))), []],
		]);
	},
);
