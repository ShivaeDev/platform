import { expect } from "vitest";
import { installedApp, workoutStory } from "#test/workout/story.ts";

workoutStory.it("the screen stays on from the start of a workout to its end", [], function* ({ presses, screenStaysOn }) {
	expect(screenStaysOn()).toBe(false);
	yield* presses("Start");
	expect(screenStaysOn()).toBe(true);
	yield* presses("Finish");
	expect(screenStaysOn()).toBe(false);
});

workoutStory.it("after a look at another app the screen stays on again", [], function* ({ presses, screenStaysOn, shows }) {
	yield* presses("Start");
	yield* shows("hidden");
	expect(screenStaysOn()).toBe(false);
	yield* shows("visible");
	expect(screenStaysOn()).toBe(true);
	yield* presses("Finish");
	expect(screenStaysOn()).toBe(false);
});

workoutStory.it("an installed app taps for each set and buzzes when the rest is over", [installedApp], function* (phone) {
	yield* phone.presses("Start");
	yield* phone.presses("Log set");
	expect([phone.taps(), phone.vibrations()]).toStrictEqual([["LIGHT"], []]);
	yield* phone.rests();
	expect([phone.vibrations(), phone.browserVibrations()]).toStrictEqual([[400], []]);
});

workoutStory.it("a browser taps and buzzes too", [], function* ({ browserVibrations, presses, rests }) {
	yield* presses("Log set");
	yield* rests();
	expect(browserVibrations()).toStrictEqual([8, 400]);
});
