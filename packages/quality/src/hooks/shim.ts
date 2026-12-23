import type { HookCommand } from "#hooks/command.ts";
import { shellWords } from "#hooks/shellWords.ts";

export const OWNER = "# Installed by @shivaedev/quality: `quality hooks install` writes it, `quality hooks uninstall` removes it.";

export function isHookShim(text: string): boolean {
	return text.split("\n").includes(OWNER);
}

// The hook moves to the checked-out worktree first, so each worktree commits under its own config and its own quality.
// Git sets GIT_DIR for a hook in a linked worktree, which makes git take the current folder as the worktree root unless GIT_WORK_TREE names it.
// Quality resolves that itself, but the global hook the shim runs first may not.
export function hookShim(directory: string, command: HookCommand): string {
	const folder = directory === "" ? "" : `/${shellWords([directory])}`;
	const exec = [shellWords(command.runner), '"$quality"', shellWords(command.args)].filter((part) => part !== "");
	return [
		"#!/bin/sh",
		OWNER,
		'if [ -n "$QUALITY_PRE_COMMIT_ACTIVE" ]; then exit 0; fi',
		"export QUALITY_PRE_COMMIT_ACTIVE=1",
		'top="$(git rev-parse --show-toplevel)" || exit 2',
		'if [ -n "$GIT_DIR" ] && [ -z "$GIT_WORK_TREE" ]; then export GIT_WORK_TREE="$top"; fi',
		'cd "$top" || exit 2',
		"status=0",
		'global_path="$(git config --global --includes --type=path --get core.hooksPath)"',
		'if [ -n "$global_path" ]; then',
		'\tglobal_hook="$global_path/pre-commit"',
		'\tif [ -x "$global_hook" ] && ! [ "$global_hook" -ef "$0" ]; then',
		'\t\t"$global_hook" "$@" || status=$?',
		"\tfi",
		"fi",
		`cd "$top"${folder} || exit 2`,
		`quality=${shellWords([command.launcher])}`,
		'if [ ! -e "$quality" ]; then',
		'\tprintf \'quality: cannot check this commit: %s/%s does not exist.\\nhelp: install the dependencies of this worktree, then commit again.\\n\' "$PWD" "$quality" >&2',
		"\texit 2",
		"fi",
		`${exec.join(" ")} || status=$?`,
		'exit "$status"',
		"",
	].join("\n");
}
