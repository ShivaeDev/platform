import { Effect } from "effect";
import type { WebOptions } from "#WebOptions.ts";

export const web = Effect.succeed({ policy: "loopback" } satisfies WebOptions);
