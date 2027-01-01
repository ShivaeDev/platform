import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { project, styledPage } from "#test/project.ts";

project.it(
	"an app that imports Tailwind can use the framework's colors and variants and sees the ready admin pages styled, and a color it forgets fails its build",
	[styledPage],
	function* ({ builds, edits, styledClasses }) {
		yield* outcomes([
			["the build", () => builds(), "built"],
			[
				"a color name, a variant and a class that only the admin tables use",
				() => styledClasses(),
				expect.arrayContaining(["bg-card", "computer:flex", "data-horizontal:block", "sm:table-header-group"]),
			],
		]);

		yield* edits("src/client/main.css", "--card: #fafafa;", "");
		expect(yield* builds()).toStrictEqual({
			failed: expect.stringContaining("The stylesheet gives no color to --card, so what uses it shows none."),
		});
	},
);
