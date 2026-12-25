import { shellWords } from "#hooks/shellWords.ts";

const MARK = "# Installed by @shivaedev/quality:";

export const OWNER = `${MARK} \`quality setup\` writes it.`;

export function isHookShim(text: string): boolean {
	return text.split("\n").some((line) => line.startsWith(MARK));
}

// The hook moves to the checked-out worktree first, so each worktree commits under its own config and its own quality.
// Git sets GIT_DIR for a hook in a linked worktree, which makes git take the current folder as the worktree root unless GIT_WORK_TREE names it.
// Quality resolves that itself, but the global hook the shim runs first may not.
export function hookShim(command: readonly string[]): string {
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
		`quality=${shellWords(command.slice(-1))}`,
		'if [ ! -e "$quality" ]; then',
		'\tprintf \'quality: cannot check this commit: %s/%s does not exist.\\nhelp: install the dependencies of this worktree, then commit again.\\n\' "$PWD" "$quality" >&2',
		"\texit 2",
		"fi",
		`${shellWords([...command, "hooks", "pre-commit"])} || status=$?`,
		'exit "$status"',
		"",
	].join("\n");
}
