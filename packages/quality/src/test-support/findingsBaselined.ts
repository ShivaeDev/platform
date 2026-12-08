import { Effect } from "effect";
import { repositoryStory } from "#test/repositoryStory.ts";
import { runQuality } from "#testing/adapters/cli.ts";

export function findingsBaselined() {
	return repositoryStory.trait("history", "quality baseline write has recorded every finding in quality-baseline.jsonl", (engine) =>
		runQuality(engine.root, "baseline", "write").pipe(
			Effect.flatMap((run) => (run.exitCode === 0 ? Effect.void : Effect.die(new Error(`quality baseline write failed: ${run.stderr}`)))),
		),
	);
}
