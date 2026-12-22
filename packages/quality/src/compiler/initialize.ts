import { API } from "@typescript/native/sync";
import { Effect } from "effect";

// The compiler is a process of its own; the Layer that starts it stops it.
export const initializeCompiler = Effect.acquireRelease(
	Effect.sync(() => ({ api: new API() })),
	({ api }) => Effect.sync(() => api.close()),
);
