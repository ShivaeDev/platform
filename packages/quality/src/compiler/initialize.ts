import type { Program, RetainedSourceFile } from "@typescript/native/sync";
import { API } from "@typescript/native/sync";
import { Effect } from "effect";

interface SharedTree {
	readonly lease: RetainedSourceFile;
	readonly text: string;
}

interface CompilerState {
	readonly api: API;
	// Packages share most library files, and the compiler reads those again once no open program holds them.
	previous: Program | undefined;
	readonly trees: Map<string, SharedTree>;
}

// The compiler is a process of its own; the Layer that starts it stops it.
export const initializeCompiler = Effect.acquireRelease(
	Effect.sync((): CompilerState => ({ api: new API(), previous: undefined, trees: new Map() })),
	({ api }) => Effect.sync(() => api.close()),
);
