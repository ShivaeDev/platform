import { expect } from "vitest";
import { recordedSpans } from "#test/recordedSpans.ts";

recordedSpans.it("records each span's name and its place under its parents", [], function* ({ names, paths, traces }) {
	yield* traces("handle request", "load user");

	expect(yield* names()).toStrictEqual(["handle request", "load user"]);
	expect(yield* paths()).toStrictEqual(["handle request", "handle request > load user"]);
});

recordedSpans.it("spans traced after the recorder's scope closes stay out of its readouts", [], function* ({ names, recorderScopeCloses, traces }) {
	yield* traces("during the story");
	yield* recorderScopeCloses();
	yield* traces("after the story");

	expect(yield* names()).toStrictEqual(["during the story"]);
});
