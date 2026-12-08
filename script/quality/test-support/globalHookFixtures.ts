import { join } from "node:path";
import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { hookStory } from "#quality/test-support/hookStory.ts";

export const RECORDING_COMMIT_MESSAGE = '#!/bin/sh\nprintf "%s\\n" "$@" >> commit-msg.log\ncat "$1" >> commit-msg.log\n';
export const RECORDING_PUSH = '#!/bin/sh\nprintf "%s\\n" "$@" >> pre-push.log\ncat >> pre-push.log\n';

// The depth limit bounds a broken shim's recursion so the regression fails without exhausting processes.
export const chainingPreCommit = [
	"#!/bin/sh",
	"export GUARD_DEPTH=$((GUARD_DEPTH + 1))",
	'[ "$GUARD_DEPTH" -lt 4 ] || exit 99',
	'hook="$(git rev-parse --git-common-dir)/hooks/pre-commit"',
	'if [ -x "$hook" ]; then "$hook" "$@"; fi',
	"",
].join("\n");

export function pushDestination() {
	return hookStory.trait("git", "a local push destination exists", function* (repository) {
		const result = yield* isolatedGit(repository.global, ["init", "--bare", join(repository.global, "remote.git")]);
		if (result.exitCode !== 0) {
			return yield* Effect.die(new Error(result.stderr));
		}
	});
}
