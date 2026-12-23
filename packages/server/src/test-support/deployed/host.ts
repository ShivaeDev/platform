import { Effect } from "effect";
import { description } from "#test/deployed/description.ts";
import { webHost } from "#webHost.ts";

export const deployedHost = webHost(description, Effect.succeed({ policy: "loopback" }));
