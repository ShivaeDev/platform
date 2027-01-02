import type { Effect } from "effect";
import type { SendServices } from "#ui/Sending.ts";

export type Serve = <A, E>(effect: Effect.Effect<A, E, SendServices>) => Effect.Effect<A, E>;
