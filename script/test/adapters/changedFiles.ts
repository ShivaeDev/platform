import { relative } from "node:path";
import { Effect } from "effect";
import { GitVCSProvider } from "vitest/node";

// Vitest limits the coverage report to the files that this same question returns.
export const changedFiles = Effect.fn("RelatedTests.changedFiles")(function* (root: string, since: string | undefined) {
	const git = new GitVCSProvider();
	const resolver = { getDependencies: () => Promise.resolve([]) };
	const files = yield* Effect.promise(() => git.findChangedFiles({ changedSince: since ?? true, resolver, root }));
	return [...new Set(files)].map((file) => relative(root, file));
});
