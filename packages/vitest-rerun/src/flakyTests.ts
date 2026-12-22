import { Effect, FileSystem, Schema } from "effect";

export const FlakyTest = Schema.Struct({
	attempts: Schema.Number,
	classname: Schema.String,
	durations: Schema.Array(Schema.Number),
	file: Schema.String,
	messages: Schema.Array(Schema.String),
	name: Schema.String,
});
export type FlakyTest = typeof FlakyTest.Type;

export const FlakyTests = Schema.Array(FlakyTest);

const encode = Schema.encodeEffect(Schema.fromJsonString(FlakyTests));

export const writeFlakyTests = Effect.fn("VitestRerun.writeFlakyTests")(function* (path: string, flaky: readonly FlakyTest[]) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.writeFileString(path, `${yield* encode(flaky)}\n`);
});
