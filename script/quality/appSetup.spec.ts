import { expect } from "vitest";
import { CLI_EXIT } from "@shivaedev/quality/testing/adapters/cli.ts";
import { appSetup, enclosedApp, stagesUnformatted, unversionedApp, worktreeApp } from "#quality/test-support/appSetup.ts";

appSetup.it("installs the active commit gate for an application", [stagesUnformatted], function* ({ setup, commit, hook }) {
	expect((yield* setup()).exitCode).toBe(CLI_EXIT.passed);
	expect(hook()).toContain("Installed by @shivaedev/quality");
	const result = yield* commit();
	expect(result.exitCode).not.toBe(CLI_EXIT.passed);
	expect(result.stderr).toContain("quality: pre-commit failed: Biome on the staged files.");
});

appSetup.it("installs the gate from a linked worktree", [worktreeApp], function* ({ setup, hook }) {
	expect((yield* setup()).exitCode).toBe(CLI_EXIT.passed);
	expect(hook()).toContain("Installed by @shivaedev/quality");
});

for (const [name, trait] of [
	["unversioned", unversionedApp],
	["enclosed", enclosedApp],
] as const) {
	appSetup.it(`leaves Git hooks alone for an ${name} application`, [trait], function* ({ setup, hook }) {
		expect((yield* setup()).exitCode).toBe(CLI_EXIT.passed);
		expect(hook()).toBeUndefined();
	});
}
