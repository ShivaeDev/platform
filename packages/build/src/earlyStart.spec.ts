import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingPages, project } from "#test/project.ts";

const STARTS_EARLY = expect.stringMatching(/<head>\s*<script>[^<]*\/api\/auth\/get-session/u);

project.it(
	"a website that signs people in asks who is there while its scripts load, and an installed app or a page without sign-in does not",
	[marketingPages()],
	function* ({ builds, edits, generatedFile, prerendered }) {
		yield* outcomes([
			["the build without sign-in", () => builds(), "built"],
			["its page", () => generatedFile("dist/index.html"), expect.not.stringContaining("get-session")],
		]);

		yield* edits(
			"src/main.ts",
			'console.log("the app boots");',
			'import { makeAuth } from "@shivaedev/react/client/adapters/makeAuth.ts";\nconsole.log(makeAuth());',
		);
		yield* outcomes([
			["the installed app's build", () => builds("native"), "built"],
			["the installed app's page", () => generatedFile("dist/index.html"), expect.not.stringContaining("get-session")],
			["the website's build", () => builds(), "built"],
			["the website's page", () => generatedFile("dist/index.html"), STARTS_EARLY],
			["the page of a signed-in person", () => prerendered(), expect.objectContaining({ "app.html": STARTS_EARLY })],
		]);
	},
);
