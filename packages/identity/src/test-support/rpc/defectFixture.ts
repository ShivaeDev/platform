import { Effect } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { RequestTracing } from "#middleware.ts";

export const SECRETS = ["key-plaintext", "token-plaintext"] as const;

class LeakyDefect extends Error {
	readonly apiKey = "key-plaintext";
}
export const Crashes = RpcGroup.make(Rpc.make("Crash")).middleware(RequestTracing);
export const Handlers = Crashes.toLayer({
	Crash: () => Effect.die(new LeakyDefect("leaky defect", { cause: { reason: "nested", token: "token-plaintext" } })),
});
