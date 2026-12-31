import { expect, it } from "vitest";
import { appName, promptOf, WISH } from "#client/scenes/order.ts";

it("the prompt says what the visitor wished for, everything they added and where to start", () => {
	expect(promptOf({ adds: ["login", "phone"], wish: " waters my  plants! " })).toBe(
		'Build me an app with Platform. It waters my plants. With log-in. On my phone. Start with "pnpm create @shivaedev/app my-app" and read its AGENTS.md.',
	);
});

it("a wish that somebody emptied is the one that the page came with", () => {
	expect(promptOf({ adds: [], wish: "  " })).toContain(`It ${WISH}.`);
});

it.each([
	["tracks my gym workouts", "Gym workouts"],
	["reminds me to water my plants", "Water my plants"],
	["lets people book a table", "Book a table"],
	["sings", "Sings"],
])("the app that %s is called %s", (wish, name) => {
	expect(appName({ wish })).toBe(name);
});
