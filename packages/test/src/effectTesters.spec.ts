import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { it } from "#it.ts";
import { clockReading } from "#test/clockReading.ts";

const EFFECT_STORY = "it.effect gives its body this test's Vitest context and a test clock at 0 ms";

it.effect(EFFECT_STORY, function* ({ task }) {
	yield* outcomes([
		["body's clock", () => clockReading, "the test clock at 0 ms"],
		["test the body was given", task.name, EFFECT_STORY],
	]);
});

it.live("it.live runs its body on the live clock", function* () {
	expect(yield* clockReading).toBe("the live clock");
});
