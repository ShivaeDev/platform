import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { updates } from "#test/updates.ts";
import { createdWith010, published010, starterAt010, starterAt020 } from "#test/updateTraits.ts";

updates.it(
	"an app whose screens are still React is told to move them first, and stays as it is",
	[
		starterAt010("draws with React", {
			"src/client/main.tsx": "export const drawnWith = 'React';\n",
			"src/server/greeting.ts": "export const greeting = 1;\n",
		}),
		createdWith010("--minimal"),
		published010,
		starterAt020("draws with Effect UI and greets differently", {
			"src/client/main.tsx": null,
			"src/server/greeting.ts": "export const greeting = 2;\n",
		}),
	],
	function* ({ answer, changedFiles, update }) {
		yield* update();

		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("Move its screens to Effect UI with the packages that it has now")],
			["changed files", () => changedFiles(), {}],
		]);
	},
);
