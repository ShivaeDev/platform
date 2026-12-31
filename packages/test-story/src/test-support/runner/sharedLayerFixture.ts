import { Context, Effect, Layer } from "effect";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";
import { note } from "#test/runner/lifecycleLog.ts";

class FileService extends Context.Service<FileService, string>()("@shivaedev/test-story/test/FileService") {}

const { effectApp } = makeEffectIt({
	layer: Layer.effect(
		FileService,
		Effect.acquireRelease(Effect.as(note("the Layer opened its service"), "the file's service"), () => note("the Layer closed its service")),
	),
});

for (const test of ["first", "second"]) {
	effectApp(`the ${test} test of the shared Layer`, function* () {
		yield* note(`the ${test} test used ${yield* FileService}`);
	});
}
