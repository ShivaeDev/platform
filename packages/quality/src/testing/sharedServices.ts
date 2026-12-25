import { Effect, Layer, Scope } from "effect";
import { services } from "#services.ts";

// Starting the compiler takes longer than most stories. It reads the files again for each program, so all files of a worker share one, which ends with the worker.
export const sharedContext = Effect.runSync(Effect.cached(Layer.buildWithScope(services, Scope.makeUnsafe())));

export const sharedServices = Layer.effectContext(sharedContext);
