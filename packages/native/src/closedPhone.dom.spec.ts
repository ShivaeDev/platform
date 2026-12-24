import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneParts } from "#test/parts/story.tsx";

phoneParts.it("an app that the phone ended leaves no tracing to the next story", [installed("iOS")], function* ({ appCloses, sendsTraces }) {
	yield* outcomes([["while it runs", () => sendsTraces(), true]]);

	yield* appCloses();
	yield* outcomes([["afterwards", () => sendsTraces(), false]]);
});
