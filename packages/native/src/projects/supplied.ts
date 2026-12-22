import { Effect } from "effect";
import type { ProjectPart, Supplied } from "#projects/Part.ts";

const NOTHING: Supplied = { files: {}, strings: {} };

// What the author of the application gives the parts from outside the repository, all of it together.
export const supplied = Effect.fn("Native.supplied")(function* (root: string, parts: readonly ProjectPart[]) {
	const given = yield* Effect.forEach(parts, ({ android }) => android?.supplied?.(root) ?? Effect.succeed(NOTHING));
	return {
		files: Object.fromEntries(given.flatMap(({ files }) => Object.entries(files))),
		strings: Object.fromEntries(given.flatMap(({ strings }) => Object.entries(strings))),
	} satisfies Supplied;
});
