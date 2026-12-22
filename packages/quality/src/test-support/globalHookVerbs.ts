import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import type { CheckoutEngine } from "#test/checkoutVerbs.ts";
import { isolatedEnvironment } from "#testing/adapters/git.ts";

const QUALITY_RAN = /^quality: checking .* with Biome\.$/gmu;

export function homeOf({ root }: CheckoutEngine): string {
	return join(root, ".home of the author");
}

export function globalHookVerbs(engine: CheckoutEngine, tell: (line: string) => void) {
	function gitAs(...args: readonly string[]) {
		return runCommand("git", args, { cwd: engine.root, env: { ...isolatedEnvironment(engine.root), ...engine.environment } });
	}
	return {
		globalHookLog: () =>
			Effect.sync(() => {
				const log = join(homeOf(engine), "hooks.log");
				return existsSync(log) ? readFileSync(log, "utf8").trimEnd().split("\n") : [];
			}),
		localHooksPath: () => Effect.map(gitAs("config", "--local", "--get", "core.hooksPath"), ({ stdout }) => stdout.trim()),
		pushes: () =>
			Effect.gen(function* () {
				tell("the author pushes the branch");
				return (yield* gitAs("push", "--quiet", "origin", "HEAD:refs/heads/main")).exitCode === 0 ? "pushed" : "rejected";
			}),
		qualityChecks: () => Effect.sync(() => [...(engine.commit?.stderr ?? "").matchAll(QUALITY_RAN)].map(([line]) => line)),
	};
}
