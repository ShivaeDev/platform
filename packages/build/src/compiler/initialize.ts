import type { API, Program } from "@typescript/native/sync";
import { Effect, Ref, Scope } from "effect";
import { startedApi } from "#adapters/startedApi.ts";

export interface StartedCompiler {
	readonly api: API;
	readonly listed: Map<string, readonly string[]>;
	// TypeScript keeps a file parsed only while some program holds it, so the last program stays until the next one is read.
	readonly program: Ref.Ref<Program | undefined>;
}

const startedCompiler = Effect.acquireRelease(
	Effect.map(Ref.make<Program | undefined>(undefined), (program): StartedCompiler => ({ ...startedApi(), program })),
	({ api }) => Effect.sync(() => api.close()),
);

// The compiler is a process of its own. It starts with the first question, so a run with nothing to do starts none, and the
// Layer that holds this state stops it.
export const initializeCompiler = Effect.gen(function* () {
	const scope = yield* Effect.scope;
	return { started: yield* Effect.cached(Scope.provide(startedCompiler, scope)) };
});

export type CompilerState = Effect.Success<typeof initializeCompiler>;
