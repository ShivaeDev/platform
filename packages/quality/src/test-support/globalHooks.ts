import { chmodSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkoutStory } from "#test/checkoutStory.ts";
import { builtRepository } from "#test/checkoutVerbs.ts";
import { homeOf } from "#test/globalHookVerbs.ts";
import { git } from "#testing/adapters/git.ts";
import { writes } from "#testing/adapters/hookRepository.ts";

export interface GlobalHook {
	readonly executable?: boolean;
	readonly exit?: number;
	readonly name: string;
	readonly reads?: "message" | "stdin";
	readonly starts?: "the repository's own hook";
}

const READS = { message: 'cat "$1"', stdin: "cat" };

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
		`{ printf "%s\\n" ${name} "$@"; ${reads === undefined ? "" : `${READS[reads]}; `}} >> "${log}"`,
		`exit ${exit}`,
		"",
	].join("\n");
}

function told({ executable = true, exit = 0, name, starts }: GlobalHook): string {
	return `${executable ? "" : "a non-executable "}${name}${starts === undefined ? "" : ` that starts ${starts}`}${exit === 0 ? "" : " that fails"}`;
}

export function globalHooks(hooks: readonly GlobalHook[], path?: string) {
	return checkoutStory.trait(
		"hook",
		`the author's global Git config sets core.hooksPath to ${path ?? "a folder in their home"} with ${hooks.map(told).join(", ")}`,
		(engine) => {
			const home = homeOf(engine);
			const directory = resolve(builtRepository(engine).root, path ?? join(home, "hooks"));
			writes(home, "gitconfig", `[core]\n\thooksPath = "${path ?? directory}"\n`);
			for (const hook of hooks) {
				writes(directory, hook.name, script(join(home, "hooks.log"), hook));
				chmodSync(join(directory, hook.name), hook.executable === false ? 0o644 : 0o755);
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

export function hooksPath(path: string) {
	return checkoutStory.trait("hook", `another hook manager sets the repository's core.hooksPath to ${path}`, function* (engine) {
		yield* git(engine.root, "config", "--local", "core.hooksPath", path);
	});
}
