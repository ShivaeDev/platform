import { Effect, FileSystem, Path } from "effect";
import { gitOutput } from "#server/release/gitOutput.ts";
import { refuse } from "#server/release/Refused.ts";

// The real path of a file that holds a key. One inside the repository is a commit away from being published, also when git ignores it.
export const keyFile = Effect.fn("Native.keyFile")(function* (root: string, file: string, what: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const place = path.resolve(root, file);
	const found = yield* fs.realPath(place).pipe(Effect.catch(() => refuse(`There is no ${what} at ${place}`)));
	const repository = yield* fs.realPath((yield* gitOutput(root, ["rev-parse", "--show-toplevel"])).trim());
	if (`${found}${path.sep}`.startsWith(`${repository}${path.sep}`)) {
		return yield* refuse(`Move the ${what} out of the repository, where one careless commit would publish it: ${found}`);
	}
	return found;
});
