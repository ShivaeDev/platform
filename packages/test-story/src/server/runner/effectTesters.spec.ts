import { Effect } from "effect";
import { expect } from "vitest";
import { clockApp } from "#test/runner/clockApp.ts";

const CONTEXT_STORY = "a body is given its own test's Vitest context";

clockApp(CONTEXT_STORY, function* ({ task }) {
	expect(yield* Effect.succeed(task.name)).toBe(CONTEXT_STORY);
});

// Every other story here runs through the runner that it checks. Vitest judges this one, so it catches a runner that skips bodies or loses failures.
clockApp.fails("a body that fails fails its test", () => Effect.fail("refused"));
