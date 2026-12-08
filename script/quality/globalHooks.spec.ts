import { expect } from "vitest";
import { globalHook, hookStory, includedGlobalConfig, qualityFails } from "#quality/test-support/hookStory.ts";

hookStory.it(
	"blocks a commit when an included global guard fails",
	[globalHook(7), includedGlobalConfig("include")],
	function* ({ git, hooks, recorded }) {
		const before = recorded.globalConfig();
		const installed = yield* hooks.run("install");
		expect(installed.exitCode).toBe(0);
		const exitCode = git.commit().status;
		expect(exitCode).toBe(1);
		expect(recorded.globalLog()).toBe("global\n");
		expect(recorded.qualityLog()).toBe("quality\n");
		expect(installed.stdout).toContain("chaining global pre-commit hook");
		expect((yield* hooks.run("status")).stdout).toContain("chaining global pre-commit hook");
		expect(recorded.globalConfig()).toBe(before);
	},
);

hookStory.it(
	"blocks a commit when a conditionally included global guard fails",
	[globalHook(7), includedGlobalConfig("includeIf")],
	function* ({ git, hooks, recorded }) {
		const before = recorded.globalConfig();
		const installed = yield* hooks.run("install");
		expect(installed.exitCode).toBe(0);
		const exitCode = git.commit().status;
		expect(exitCode).toBe(1);
		expect(recorded.globalLog()).toBe("global\n");
		expect(recorded.qualityLog()).toBe("quality\n");
		expect(installed.stdout).toContain("chaining global pre-commit hook");
		expect((yield* hooks.run("status")).stdout).toContain("chaining global pre-commit hook");
		expect(recorded.globalConfig()).toBe(before);
	},
);

hookStory.it(
	"blocks a commit when Quality fails alongside a passing global guard",
	[globalHook(), qualityFails()],
	function* ({ git, hooks, recorded }) {
		expect((yield* hooks.run("install")).exitCode).toBe(0);
		const commit = git.commit();
		const exitCode = commit.status;
		expect(exitCode).toBe(1);
		expect(commit.stderr).toContain("quality: pre-commit failed");
		expect(recorded.globalLog()).toBe("global\n");
		expect(recorded.qualityLog()).toBe("quality\n");
	},
);

hookStory.it("does not chain itself when the global path points at Quality", [], function* ({ git, hooks, recorded }) {
	expect((yield* hooks.run("install")).exitCode).toBe(0);
	const path = git.config("--local", "--get", "core.hooksPath").stdout.trim();
	expect(git.config("--global", "core.hooksPath", path).status).toBe(0);
	expect((yield* hooks.run("install")).stdout).toContain("no executable global pre-commit hook to chain");
	expect(git.commit().status).toBe(0);
	expect(recorded.qualityLog()).toBe("quality\n");
});

hookStory.it("keeps a later local hooks path when uninstalling", [], function* ({ git, hooks }) {
	expect((yield* hooks.run("install")).exitCode).toBe(0);
	expect(git.config("--local", "core.hooksPath", ".other-hooks").status).toBe(0);
	expect((yield* hooks.run("uninstall")).exitCode).toBe(0);
	expect(git.config("--local", "--get", "core.hooksPath").stdout.trim()).toBe(".other-hooks");
});

hookStory.it("runs Quality and the global guard without changing global config", [globalHook()], function* ({ git, hooks, recorded }) {
	const before = recorded.globalConfig();
	const installed = yield* hooks.run("install");
	expect(installed.exitCode).toBe(0);
	expect(installed.stdout).toContain("set repository-local core.hooksPath");
	expect(installed.stdout).toContain("chaining global pre-commit hook");
	expect((yield* hooks.run("status")).exitCode).toBe(0);
	expect(git.commit().status).toBe(0);
	expect(recorded.qualityLog()).toBe("quality\n");
	expect(recorded.globalLog()).toBe("global\n");
	expect(recorded.globalConfig()).toBe(before);
});

hookStory.it("blocks a commit when the global guard fails and still runs Quality", [globalHook(7)], function* ({ git, hooks, recorded }) {
	expect((yield* hooks.run("install")).exitCode).toBe(0);
	const exitCode = git.commit().status;
	expect(exitCode).toBe(1);
	expect(recorded.globalLog()).toBe("global\n");
	expect(recorded.qualityLog()).toBe("quality\n");
});

hookStory.it("runs Quality alone without a global hooks path", [], function* ({ git, hooks, recorded }) {
	expect((yield* hooks.run("install")).stdout).toContain("no executable global pre-commit hook to chain");
	expect(git.commit().status).toBe(0);
	expect(recorded.qualityLog()).toBe("quality\n");
	expect(recorded.globalLog()).toBe("");
});

hookStory.it("ignores a non-executable global hook", [globalHook(7, false)], function* ({ git, hooks, recorded }) {
	expect((yield* hooks.run("install")).stdout).toContain("no executable global pre-commit hook to chain");
	expect(git.commit().status).toBe(0);
	expect(recorded.qualityLog()).toBe("quality\n");
	expect(recorded.globalLog()).toBe("");
});

hookStory.it(
	"resolves a relative global path from the committing worktree root",
	[globalHook(0, true, ".global-hooks")],
	function* ({ git, hooks, recorded }) {
		expect((yield* hooks.run("install")).exitCode).toBe(0);
		expect(git.commit().status).toBe(0);
		expect(recorded.globalLog()).toBe("global\n");
		expect(recorded.qualityLog()).toBe("quality\n");
	},
);

hookStory.it("reports an effective hooks path that stops running Quality", [], function* ({ git, hooks }) {
	let exitCode = (yield* hooks.run("status")).exitCode;
	expect(exitCode).toBe(1);
	expect((yield* hooks.run("install")).exitCode).toBe(0);
	expect(git.config("--local", "core.hooksPath", ".other-hooks").status).toBe(0);
	const status = yield* hooks.run("status");
	exitCode = status.exitCode;
	expect(exitCode).toBe(1);
	expect(status.stderr).toContain("does not run Quality's pre-commit hook");
});

hookStory.it("restores global hooks on uninstall", [globalHook()], function* ({ git, hooks, recorded }) {
	const before = recorded.globalConfig();
	expect((yield* hooks.run("install")).exitCode).toBe(0);

	const uninstalled = yield* hooks.run("uninstall");

	expect(uninstalled.exitCode).toBe(0);
	const exitCode = git.config("--local", "--get", "core.hooksPath").status;
	expect(exitCode).toBe(1);
	expect(git.commit().status).toBe(0);
	expect(recorded.qualityLog()).toBe("");
	expect(recorded.globalLog()).toBe("global\n");
	expect(recorded.globalConfig()).toBe(before);
});
