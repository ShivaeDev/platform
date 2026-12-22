import type { RetainedSourceFile } from "@typescript/native/sync";
import { API } from "@typescript/native/sync";
import { Effect } from "effect";

interface SharedTree {
	readonly lease: RetainedSourceFile;
	readonly text: string;
}

// The compiler is a process of its own; the Layer that starts it stops it.
export const initializeCompiler = Effect.acquireRelease(
	Effect.sync(() => ({ api: new API(), trees: new Map<string, SharedTree>() })),
	({ api }) => Effect.sync(() => api.close()),
);
