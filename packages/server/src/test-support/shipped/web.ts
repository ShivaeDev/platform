import { Effect } from "effect";
import { nobodySignedIn } from "#test/nobody.ts";
import type { WebOptions } from "#WebOptions.ts";

export const web = Effect.succeed({ sessions: nobodySignedIn } satisfies WebOptions);
