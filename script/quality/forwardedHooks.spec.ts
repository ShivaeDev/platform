import { expect } from "vitest";
import { CLI_EXIT } from "@shivaedev/quality/testing/adapters/cli.ts";
import { chainingPreCommit, pushDestination, RECORDING_COMMIT_MESSAGE, RECORDING_PUSH } from "#quality/test-support/globalHookFixtures.ts";
import { CHECKED_NOTHING, globalHook, hookStory } from "#quality/test-support/hookStory.ts";

hookStory.it(
	"keeps commit-msg and pre-push guards running with their arguments and input",
	[globalHook(), pushDestination()],
	function* ({ git, hooks, recorded }) {
		yield* hooks.writeGlobal("commit-msg", RECORDING_COMMIT_MESSAGE);
		yield* hooks.writeGlobal("pre-push", RECORDING_PUSH);
		expect((yield* hooks.run("install")).exitCode).toBe(CLI_EXIT.passed);
		const committed = yield* git.commit();
		expect(committed.exitCode).toBe(CLI_EXIT.passed);
		expect(recorded.hookLog("commit-msg")).toBe(".git/COMMIT_EDITMSG\nChecked\n");
		const pushed = yield* git.push();
		expect(pushed.exitCode).toBe(CLI_EXIT.passed);
		expect(recorded.hookLog("pre-push")).toMatch(/^(?<destination>.+\/remote.git)\n\k<destination>\nHEAD [a-f0-9]{40} refs\/heads\/main 0{40}\n$/u);
		expect(recorded.qualityChecks()).toStrictEqual([CHECKED_NOTHING]);
	},
);

hookStory.it("runs a global reference-transaction guard added after installation", [globalHook()], function* ({ git, hooks, recorded }) {
	expect((yield* hooks.run("install")).exitCode).toBe(CLI_EXIT.passed);
	yield* hooks.writeGlobal(
		"reference-transaction",
		'#!/bin/sh\nprintf "%s\\n" "$@" >> reference-transaction.log\ncat >> reference-transaction.log\n',
	);
	expect((yield* git.commit()).exitCode).toBe(CLI_EXIT.passed);
	expect(recorded.hookLog("reference-transaction")).toMatch(/(?:^|\n)prepared\n[a-f0-9]{40} [a-f0-9]{40} refs\/heads\/main\n/u);
	expect(recorded.hookLog("reference-transaction")).toContain("committed\n");
});

hookStory.it("preserves a forwarded hook's arguments, stdin and failing exit status", [globalHook()], function* ({ git, hooks, recorded }) {
	expect((yield* hooks.run("install")).exitCode).toBe(CLI_EXIT.passed);
	yield* hooks.writeGlobal("pre-push", '#!/bin/sh\nprintf "%s\\n" "$@" >> pre-push.log\ncat >> pre-push.log\nexit 7\n');
	const exitCode = (yield* git.runHook("pre-push", ["origin", "destination with spaces"], "pending refs\n")).exitCode;
	expect(exitCode).toBe(7);
	expect(recorded.hookLog("pre-push")).toBe("origin\ndestination with spaces\npending refs\n");
});

hookStory.it(
	"leaves global commit and push guards in effect after uninstall",
	[globalHook(), pushDestination()],
	function* ({ git, hooks, recorded }) {
		yield* hooks.writeGlobal("commit-msg", RECORDING_COMMIT_MESSAGE);
		yield* hooks.writeGlobal("pre-push", RECORDING_PUSH);
		expect((yield* hooks.run("install")).exitCode).toBe(CLI_EXIT.passed);
		const committed = yield* git.commit();
		const pushed = yield* git.push();
		expect(committed.exitCode).toBe(CLI_EXIT.passed);
		expect(pushed.exitCode).toBe(CLI_EXIT.passed);
		expect(recorded.hookLog("commit-msg")).toBe(".git/COMMIT_EDITMSG\nChecked\n");
		expect(recorded.hookLog("pre-push")).toContain("refs/heads/main");
		expect((yield* hooks.run("uninstall")).exitCode).toBe(CLI_EXIT.passed);
		const committedAfter = yield* git.commit();
		const pushedAfter = yield* git.push();
		expect(committedAfter.exitCode).toBe(CLI_EXIT.passed);
		expect(pushedAfter.exitCode).toBe(CLI_EXIT.passed);
		expect(recorded.hookLog("commit-msg")).toBe(".git/COMMIT_EDITMSG\nChecked\n.git/COMMIT_EDITMSG\nChecked\n");
		expect(recorded.hookLog("pre-push")).toMatch(/refs\/heads\/main[\s\S]+refs\/heads\/main/u);
		expect(recorded.qualityChecks()).toStrictEqual([CHECKED_NOTHING]);
	},
);

for (const localPath of [true, false]) {
	hookStory.it(
		`runs Quality once when a global guard chains the repository hook with local hooksPath ${localPath ? "set" : "unset"}`,
		[globalHook()],
		function* ({ git, hooks, recorded }) {
			yield* hooks.writeGlobal("pre-commit", chainingPreCommit);
			expect((yield* hooks.run("install")).exitCode).toBe(CLI_EXIT.passed);
			if (!localPath) {
				expect((yield* git.config("--local", "--unset-all", "core.hooksPath")).exitCode).toBe(CLI_EXIT.passed);
			}
			expect((yield* git.commit()).exitCode).toBe(CLI_EXIT.passed);
			expect(recorded.qualityChecks()).toStrictEqual([CHECKED_NOTHING]);
		},
	);
}

hookStory.it(
	"flags a legacy installation that hides global guards and repairs it on reinstall",
	[globalHook()],
	function* ({ git, hooks, recorded }) {
		yield* hooks.writeGlobal("commit-msg", RECORDING_COMMIT_MESSAGE);
		expect((yield* hooks.run("install")).exitCode).toBe(CLI_EXIT.passed);
		const forwarding = (yield* git.config("--local", "--get", "core.hooksPath")).stdout.trim();
		expect((yield* git.config("--local", "core.hooksPath", `${forwarding}/..`)).exitCode).toBe(CLI_EXIT.passed);
		const status = yield* hooks.run("status");
		expect(status.exitCode).toBe(CLI_EXIT.rejected);
		expect(status.stderr).toContain("hides global hooks");
		expect(status.stderr).toContain("quality hooks install");

		const reinstalled = yield* hooks.run("install");

		expect(reinstalled.exitCode).toBe(CLI_EXIT.passed);
		expect((yield* hooks.run("status")).exitCode).toBe(CLI_EXIT.passed);
		const committed = yield* git.commit();
		expect(committed.exitCode).toBe(CLI_EXIT.passed);
		expect(recorded.hookLog("commit-msg")).toBe(".git/COMMIT_EDITMSG\nChecked\n");
	},
);
