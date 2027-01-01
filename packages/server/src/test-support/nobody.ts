import { Effect, Layer, Option } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

export const nobodySignedIn = { origin: () => true, provider: { get: () => Effect.succeed(Option.none()) } } satisfies SessionPolicy["Service"];
export const nobody = Layer.succeed(SessionPolicy, nobodySignedIn);
