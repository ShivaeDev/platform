import type { Effect } from "effect";

export type JobRequest<A = unknown, E = unknown> = Effect.Effect<A, E, string>;
