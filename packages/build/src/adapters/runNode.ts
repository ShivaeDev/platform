import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Cause, Effect, Exit, Layer, ManagedRuntime } from "effect";
import { Compiler } from "#compiler/service.ts";

const services = Layer.mergeAll(NodeServices.layer, NodeCrypto.layer);

const generatorServices = Layer.merge(services, Compiler.layer);

function valueOrThrow<A, E>(exit: Exit.Exit<A, E>): A {
	if (Exit.isSuccess(exit)) {
		return exit.value;
	}
	const failure = Cause.squash(exit.cause);
	throw failure instanceof Error ? failure : new Error(String(failure), { cause: failure });
}

// Runs an effect for a tool that awaits a Promise, failing it with the effect's own error.
export async function runNode<A, E>(effect: Effect.Effect<A, E, Layer.Success<typeof services>>): Promise<A> {
	return valueOrThrow(await Effect.runPromiseExit(Effect.provide(effect, services)));
}

export type GeneratorServices = Layer.Success<typeof generatorServices>;

export interface GeneratorRuntime {
	readonly close: () => Promise<void>;
	readonly run: <A, E>(effect: Effect.Effect<A, E, GeneratorServices>) => Promise<A>;
}

// Keeps the compiler one run started for the next, until it is closed.
export function generatorRuntime(): GeneratorRuntime {
	const runtime = ManagedRuntime.make(generatorServices);
	return { close: () => runtime.dispose(), run: async (effect) => valueOrThrow(await runtime.runPromiseExit(effect)) };
}
