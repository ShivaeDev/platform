import type { Effect, Layer } from "effect";
import type { RpcClient } from "effect/rpc";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";

export interface Browser {
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
	readonly roleNames: Readonly<Record<string, string>>;
	readonly session: RememberedSession | null;
	readonly signOut: Effect.Effect<void>;
	readonly tell: (line: string) => void;
}
