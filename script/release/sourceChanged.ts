import { Effect } from "effect";
import type { WorkspacePackage } from "@shivaedev/releases/model.ts";
import { git } from "#release/git.ts";

const UNPUBLISHED = ["*.spec.ts", "*.spec.tsx", "*.test.ts", "*.test.tsx", "*/test-support/*"].map((pattern) => `:(exclude)${pattern}`);

// Packages name each other's files in their types, so one that is published again needs what the others became since.
export const sourceChanged = Effect.fn("Release.sourceChanged")(function* (root: string, { directory, manifest }: WorkspacePackage) {
	const versions = yield* git(root, "log", "--format=%H", `-S"version": "${manifest.version}"`, "--", `${directory}/package.json`);
	const released = versions.split("\n").at(-1);
	if (released === undefined || released === "") {
		return false;
	}
	return (yield* git(root, "diff", "--name-only", released, "HEAD", "--", `${directory}/src`, ...UNPUBLISHED)) !== "";
});
