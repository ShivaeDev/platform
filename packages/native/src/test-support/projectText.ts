import { Effect, FileSystem, Path } from "effect";

export function attributes(text: string, pattern: RegExp): readonly string[] {
	return [...text.matchAll(pattern)].map(({ groups: { value = "" } = {} }) => value);
}

export const textOf = Effect.fn("NativeStory.textOf")(function* (root: string, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return (yield* fs.exists(path.join(root, file))) ? yield* fs.readFileString(path.join(root, file)) : undefined;
});
