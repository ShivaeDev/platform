import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { compiler } from "#test/compiler.ts";

// One tsc run checks every invalid fixture and one emits the valid declarations; each story reads its part of those runs.
let invalidRun: Effect.Success<typeof compiler.invalid> | undefined;
let validRun: Effect.Success<typeof compiler.declarations> | undefined;

const diagnosticsOf = Effect.fnUntraced(function* (engine: typeof compiler, fixture: string) {
	invalidRun ??= yield* engine.invalid;
	const output = invalidRun.stderr || invalidRun.stdout;
	return output
		.split(/(?=^src\/test-support\/fixtures\/invalid\/)/mu)
		.filter((message) => message.startsWith(`src/test-support/fixtures/invalid/${fixture}.ts(`))
		.join("\n");
});

const declares = Effect.fnUntraced(function* (engine: typeof compiler, marker: string) {
	validRun ??= yield* engine.declarations;
	const { declaration, result } = validRun;
	const diagnostics = result.stderr || result.stdout;
	if (result.exitCode !== 0 || diagnostics !== "") {
		return `failed with ${diagnostics}`;
	}
	return declaration.includes(marker) ? `compiled cleanly, declaring ${marker}` : `compiled without ${marker}`;
});

export const compilerStory = storyKit({
	create: () => Effect.succeed(compiler),
	layer: NodeServices.layer,
	name: "contract compiler",
	stages: [],
	verbs: (engine, story) => ({
		*compileInvalid(fixture: string) {
			story.tell(`tsc checks the invalid ${fixture} fixture`);
			const diagnostics = yield* diagnosticsOf(engine, fixture);
			return diagnostics === "" ? "no diagnostics" : diagnostics;
		},
		compileValid: () => {
			story.tell("tsc compiles the valid contract, binding and handlers to declarations");
			return declares(engine, 'Rpc<"notes.rename"');
		},
		compileValidModule: () => {
			story.tell("tsc compiles a module defined from operations written as payload and run, and the requirements of its handlers");
			return declares(engine, 'Module<"sessionNotes"');
		},
		compileValidRuns: () => {
			story.tell("tsc compiles the operations written as payload and run, their run types and their contract to declarations");
			return declares(engine, 'Contract<"runNotes"');
		},
	}),
});
