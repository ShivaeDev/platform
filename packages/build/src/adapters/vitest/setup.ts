import { Effect, Option } from "effect";
import type { TestProject } from "vitest/node";
import { runNode } from "#adapters/runNode.ts";
import { Compiler } from "#compiler/service.ts";
import { generateRound } from "#generateRound.ts";

// A Vitest global setup: every module's files are written before the first test file loads, and a refusal stops the run.
export async function setup(project: TestProject): Promise<void> {
	const round = await runNode(Effect.provide(generateRound(project.config.root), Compiler.layer));
	if (Option.isSome(round.refusal)) {
		throw new Error(round.refusal.value);
	}
}
