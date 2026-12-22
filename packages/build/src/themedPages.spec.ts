import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingPages, project } from "#test/project.ts";

const TURNS_BEFORE_THE_FIRST_PAINT = expect.stringMatching(/<head>.*<script>[^<]*prefers-color-scheme[^<]*<\/script>.*<\/head>/su);

project.it(
	"every page of an app whose index.html names a theme turns light or dark before its first paint",
	[marketingPages("https://example.com/app")],
	function* ({ browserOpensThePage, builds, edits, generatedFile, prerendered, startsTheDevServer }) {
		yield* outcomes([
			["the build without a theme", () => builds(), "built"],
			["its page", () => generatedFile("dist/index.html"), expect.not.stringContaining("prefers-color-scheme")],
		]);

		yield* edits("index.html", "<html>", '<html data-theme="dark">');
		yield* outcomes([
			["the installed app's build", () => builds("native"), "built"],
			["the installed app's page", () => generatedFile("dist/index.html"), TURNS_BEFORE_THE_FIRST_PAINT],
			["the website's build", () => builds(), "built"],
			["the website's page", () => generatedFile("dist/index.html"), TURNS_BEFORE_THE_FIRST_PAINT],
			["a marketing page", () => Effect.map(prerendered(), (pages) => pages["about.html"]), TURNS_BEFORE_THE_FIRST_PAINT],
			["the dev server", () => startsTheDevServer(), "started"],
			["the dev server's page", () => browserOpensThePage(), TURNS_BEFORE_THE_FIRST_PAINT],
		]);
	},
);
