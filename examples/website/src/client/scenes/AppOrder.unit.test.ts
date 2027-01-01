import { expect, it } from "vitest";
import { appName, DEFAULT_WISH, promptFor } from "#client/scenes/AppOrder.ts";

it("the prompt holds the tidied wish, a sentence for each feature and the first step", () => {
	expect(promptFor({ features: ["login", "phone"], wish: " waters my  plants! " })).toBe(
		'Build me an app with Platform. It waters my plants. With log-in. On my phone. Start with "pnpm create @shivaedev/app my-app" and read its AGENTS.md.',
	);
});

it("an empty wish becomes the default wish", () => {
	expect(promptFor({ features: [], wish: "  " })).toContain(`It ${DEFAULT_WISH}.`);
});

it.each([
	["tracks my gym workouts", "Gym workouts"],
	["reminds me to water my plants", "Water my plants"],
	["lets people book a table", "Book a table"],
	["sings", "Sings"],
])("the app that %s is called %s", (wish, name) => {
	expect(appName({ wish })).toBe(name);
});
