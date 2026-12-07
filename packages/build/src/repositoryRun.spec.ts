import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rejectionTagsOf } from "#test/generatedText.ts";
import { generator } from "#test/generator.ts";
import { shelvesProject } from "#test/shelvesProject.ts";

const SHELVES = "src/generated/modules/shelves/shelves.ts";

generator.it(
	"an operation that builds a repository as it reads generates, and its wire declares none of the repository build errors as rejections",
	[shelvesProject()],
	function* ({ generatedFile, generates }) {
		yield* outcomes([
			["generate", () => generates(), { files: { [SHELVES]: "written" }, problems: [], result: "succeeded" }],
			["count's rejections", () => generatedFile(SHELVES).pipe(Effect.map((text) => rejectionTagsOf(text, "count"))), []],
		]);
	},
);
