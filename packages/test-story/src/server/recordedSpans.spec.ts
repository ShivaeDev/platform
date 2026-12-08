import { expect } from "vitest";
import { recordedSpans } from "#test/recordedSpans.ts";

recordedSpans.it("records each span's name and its place under its parents", [], function* ({ names, paths, traces }) {
	yield* traces("handle request", "load user");

	expect(yield* names()).toStrictEqual(["handle request", "load user"]);
	expect(yield* paths()).toStrictEqual(["handle request", "handle request > load user"]);
});

recordedSpans.it("records the value of each attribute a traced span carries", [], function* ({ attributeValues, tracesWithAttribute }) {
	yield* tracesWithAttribute("send email", "email.template", "welcome");

	expect(yield* attributeValues()).toStrictEqual(["welcome"]);
});

recordedSpans.it("spans traced after the recorder's scope closes stay out of its readouts", [], function* ({ names, recorderScopeCloses, traces }) {
	yield* traces("during the story");
	yield* recorderScopeCloses();
	yield* traces("after the story");

	expect(yield* names()).toStrictEqual(["during the story"]);
});

recordedSpans.it(
	"waiting for a span's end returns once that span ends",
	[],
	function* ({ slowWorkFinishes, startsSlowWork, waitForSpanEnd, waitOutcome, waitStatus }) {
		yield* startsSlowWork("slow work");
		yield* waitForSpanEnd("slow work");
		expect(yield* waitStatus()).toBe("still waiting");

		yield* slowWorkFinishes();

		expect(yield* waitOutcome()).toBe("returned");
	},
);
