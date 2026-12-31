import { chmodSync } from "node:fs";
import { join } from "node:path";
import { checkoutStory } from "#test/checkoutStory.ts";
import { homeOf } from "#test/globalHookVerbs.ts";
import { writeFiles } from "#test/writeFiles.ts";
import { git } from "#testing/adapters/git.ts";

export interface GlobalHook {
	readonly exit?: number;
	readonly name: string;
	readonly reads?: "stdin";
	readonly starts?: "the repository's own hook";
}

// The depth limit ends a hook that Quality starts again and again, so the story fails instead of filling the machine with processes.
const STARTS_REPOSITORY_HOOK = [
	"export GUARD_DEPTH=$((GUARD_DEPTH + 1))",
	'[ "$GUARD_DEPTH" -lt 4 ] || exit 99',
	'"$(git rev-parse --git-common-dir)/hooks/pre-commit" "$@"',
];

function script(log: string, { exit = 0, name, reads, starts }: GlobalHook): string {
	return [
		"#!/bin/sh",
		...(starts === undefined ? [] : STARTS_REPOSITORY_HOOK),
		`{ printf "%s\\n" ${name} "$@"; ${reads === undefined ? "" : "cat; "}} >> "${log}"`,
		`exit ${exit}`,
		"",
	].join("\n");
}

function told({ exit = 0, name, starts }: GlobalHook): string {
	return `${name}${starts === undefined ? "" : ` that starts ${starts}`}${exit === 0 ? "" : " that fails"}`;
}

export function globalHooks(hooks: readonly GlobalHook[]) {
	return checkoutStory.trait(
		"hook",
		`the author's global Git config sets core.hooksPath to a folder in their home with ${hooks.map(told).join(", ")}`,
		(engine) => {
			const home = homeOf(engine);
			const directory = join(home, "hooks");
			writeFiles(home, { content: `[core]\n\thooksPath = "${directory}"\n`, path: "gitconfig" });
			for (const hook of hooks) {
				writeFiles(directory, { content: script(join(home, "hooks.log"), hook), path: hook.name });
				chmodSync(join(directory, hook.name), 0o755);
			}
			engine.environment = { "GIT_CONFIG_GLOBAL": join(home, "gitconfig") };
		},
	);
}

export function pushDestination() {
	return checkoutStory.trait("checkout", "the repository has a remote to push to", function* (engine) {
		const remote = join(homeOf(engine), "remote.git");
		yield* git(engine.root, "init", "--quiet", "--bare", remote);
		yield* git(engine.root, "remote", "add", "origin", remote);
	});
}
