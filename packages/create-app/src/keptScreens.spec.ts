import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { packageJson } from "#test/settingEdits.ts";
import { updates } from "#test/updates.ts";
import { appCommits, createdWith010, lastReactStarter, published010, starterAt010, starterAt020 } from "#test/updateTraits.ts";

updates.it(
	"an app with React screens takes the server's changes of a starter that moved to Effect UI, the screens of the last starter with React and none newer, keeps its React packages, and gets no resource with pages for Effect UI",
	[
		starterAt010("draws with React", {
			"package.json": (source) => packageJson({ dependencies: { "react-dom": "19.0.0" } })(source).replace("{\n", '{\n\t"quality": {},\n'),
			"src/client/Menu.tsx": "export const Menu = 1;\n",
			"src/client/main.tsx": "export const drawnWith = 'React';\n",
			"src/server/greeting.ts": "export const greeting = 1;\n",
		}),
		createdWith010("--minimal"),
		published010,
		appCommits("adds a screen", {
			"src/client/Lamp.tsx": "export const Lamp = 1;\n",
		}),
		lastReactStarter("has a better menu", { "src/client/Menu.tsx": "export const Menu = 1.5;\n" }),
		starterAt020("draws with Effect UI and greets differently", {
			"package.json": (source) =>
				packageJson({ dependencies: { "effect-ui-only": "1.0.0", "react-dom": null } })(source).replace(/^.*"quality".*\n/mu, ""),
			"src/client/Menu.ts": "export const Menu = 2;\n",
			"src/client/Menu.tsx": null,
			"src/client/main.tsx": null,
			"src/server/greeting.ts": "export const greeting = 2;\n",
		}),
	],
	function* ({ addResource, answer, changedFiles, dependsOn, manifestFields, update }) {
		yield* update();

		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("got what changed in the last starter with React, and get nothing newer")],
			[
				"changed files",
				() => changedFiles(),
				{
					"src/client/Menu.tsx": "changed: export const Menu = 1.5;\n",
					"src/server/greeting.ts": "changed: export const greeting = 2;\n",
				},
			],
			["React", () => dependsOn("react-dom"), true],
			["what Quality skips among its screens", () => manifestFields(), expect.arrayContaining(["quality"])],
			["what only the new screens need", () => dependsOn("effect-ui-only"), false],
			["a resource", () => addResource("books"), expect.stringContaining("This app draws with React")],
		]);
	},
);
