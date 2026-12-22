import { Effect } from "effect";
import { start } from "#adapters/start.ts";
import { description } from "#test/deployed/description.ts";
import { webHost } from "#webHost.ts";

start(webHost(description, Effect.succeed({ policy: "loopback" })));
