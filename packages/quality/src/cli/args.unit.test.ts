import { describe, expect, it } from "vitest";
import { parseCommand } from "#cli/args.ts";

describe("parseCommand", () => {
	it.for([
		[[], { _tag: "Lint", config: undefined, rules: [], set: undefined }],
		[["lint", "--config", "tools/quality.config.ts"], { _tag: "Lint", config: "tools/quality.config.ts", rules: [], set: undefined }],
		[["lint", "--fast"], { _tag: "Lint", config: undefined, rules: [], set: "fast" }],
		[["lint", "--full"], { _tag: "Lint", config: undefined, rules: [], set: "full" }],
		[["lint", "--rule", "a/b", "--rule", "c/d"], { _tag: "Lint", config: undefined, rules: ["a/b", "c/d"], set: "full" }],
		[["fix"], { _tag: "Fix", config: undefined, paths: [] }],
		[["fix", "src/a.ts", "src/b.ts"], { _tag: "Fix", config: undefined, paths: ["src/a.ts", "src/b.ts"] }],
		[["baseline", "write"], { _tag: "BaselineWrite", config: undefined, rules: [] }],
		[["baseline", "write", "--rule", "a/b", "--rule", "c/d"], { _tag: "BaselineWrite", config: undefined, rules: ["a/b", "c/d"] }],
		[["baseline", "prune"], { _tag: "BaselinePrune", config: undefined }],
		[["baseline", "tighten", "--staged"], { _tag: "BaselineTighten", config: undefined, staged: true }],
		[["baseline", "tighten"], { _tag: "BaselineTighten", config: undefined, staged: false }],
		[["hooks", "install"], { _tag: "HooksInstall", config: undefined, force: false }],
		[["hooks", "install", "--force", "--config", "app/quality.config.ts"], { _tag: "HooksInstall", config: "app/quality.config.ts", force: true }],
		[["hooks", "uninstall"], { _tag: "HooksUninstall" }],
		[["hooks", "pre-commit"], { _tag: "HooksPreCommit", config: undefined }],
		[["--help"], { _tag: "Help" }],
		[["help"], { _tag: "Help" }],
	] satisfies ReadonlyArray<readonly [unknown, unknown]>)("reads %j as its command", ([args, command]) => {
		expect(parseCommand(args)).toStrictEqual({ _tag: "Parsed", command });
	});

	it.for([
		[["lint", "--bogus"], "Unknown option"],
		[["ci", "--rule", "a/b"], "--rule applies only to baseline write and lint"],
		[["baseline"], "baseline takes write, prune, tighten, merge or install-driver"],
		[["baseline", "write", "--staged"], "--staged applies only to baseline tighten"],
		[["baseline", "write", "now"], "unknown command"],
		[["check"], "unknown command"],
		[["hooks"], "hooks takes install, uninstall, status or pre-commit"],
		[["hooks", "pre-commit", "--force"], "--force applies only to hooks install"],
		[["lint", "--fast", "--full"], "--fast excludes --full and --rule"],
		[["lint", "--fast", "--rule", "a/b"], "--fast excludes --full and --rule"],
		[["baseline", "write", "--fast"], "--fast applies only to lint"],
	] satisfies ReadonlyArray<readonly [unknown, unknown]>)("refuses %j with its usage problem", ([args, problem]) => {
		expect(parseCommand(args)).toStrictEqual({ _tag: "Usage", problem: expect.stringContaining(problem) });
	});
});
