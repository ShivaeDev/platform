import { Effect, FileSystem, Path } from "effect";
import { isInRepository } from "#repositoryOf.ts";
import { refuse } from "#server/release/Refused.ts";

// The real path of a file that holds a key.
export const keyFile = Effect.fn("Native.keyFile")(function* (root: string, file: string, what: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const place = path.resolve(root, file);
	const found = yield* fs.realPath(place).pipe(Effect.catch(() => refuse(`There is no ${what} at ${place}`)));
	if (yield* isInRepository(root, found)) {
		return yield* refuse(`Move the ${what} out of the repository, where one careless commit would publish it: ${found}`);
	}
	return found;
});
