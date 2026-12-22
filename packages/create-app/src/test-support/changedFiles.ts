import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { GENERATION_FILE } from "#generation.ts";

const STATES: Readonly<Record<string, string>> = { "A": "added", "D": "removed", "M": "changed", "UD": "deleted by the starter", "UU": "conflict" };

// The generation record has a readout of its own.
export const changedFiles = Effect.fn("CreateAppStory.changedFiles")(function* (app: string) {
	const prefix = (yield* isolatedGit(app, ["rev-parse", "--show-prefix"])).stdout.trim();
	const status = (yield* isolatedGit(app, ["status", "--porcelain", "-z", "--no-renames", "--", "."])).stdout;
	return Object.fromEntries(
		status
			.split("\0")
			.filter((line) => line !== "")
			.map((line) => [line.slice(3 + prefix.length), STATES[line.slice(0, 2).trim()] ?? line.slice(0, 2)] as const)
			.filter(([path]) => path !== GENERATION_FILE)
			.map(([path, state]) => [path, state === "removed" ? state : `${state}: ${readFileSync(join(app, path), "utf8")}`]),
	);
});
