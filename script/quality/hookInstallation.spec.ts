import { expect } from "vitest";
import { hookStory } from "#quality/test-support/hookStory.ts";

hookStory.it("installs an executable pre-commit hook that runs the checked-out worktree's quality", [], function* ({ git, hooks }) {
	expect(yield* hooks.run("install")).toStrictEqual({
		exitCode: 0,
		stderr: "",
		stdout: `quality: installed the pre-commit hook at ${hooks.path()}; each commit runs \`node_modules/.bin/quality hooks pre-commit\`.\nquality: set repository-local core.hooksPath to ${hooks.directory()}.\nquality: no executable global pre-commit hook to chain.\n`,
	});
	expect(hooks.permissions()).toStrictEqual({
		group: { execute: true, read: true, write: false },
		others: { execute: true, read: true, write: false },
		owner: { execute: true, read: true, write: true },
	});
	expect((yield* git.config("--local", "--get", "core.hooksPath")).stdout.trim()).toBe(hooks.directory());
});
