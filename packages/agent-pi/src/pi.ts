import { Effect, Layer } from "effect";
import { Backend, type ConfiguredBackend } from "@shivaedev/agent/backend.ts";
import { listPiModels } from "#adapters/listPiModels.ts";
import { makeOperations } from "#makeOperations.ts";
import type { PiOptions } from "#PiOptions.ts";
import { PiSdk } from "#PiSdk.ts";
import { textOf } from "#textOf.ts";

export function pi(options: PiOptions = {}): Layer.Layer<Backend> {
	return Layer.effect(
		Backend,
		Effect.gen(function* (): Effect.fn.Return<ConfiguredBackend> {
			const sdk = yield* PiSdk;
			const operations = yield* makeOperations(options);
			return {
				backend: "pi",
				events: operations.events,
				features: {
					imageInput: { reason: "only text input is implemented", support: "unsupported" },
					interruption: {
						implementation: { interrupt: (receipt) => operations.lookup(receipt).pipe(Effect.flatMap((run) => run.interrupt)) },
						support: "supported",
					},
					models: { implementation: { list: listPiModels.pipe(Effect.provideService(PiSdk, sdk)) }, support: "supported" },
					queuedInput: {
						implementation: {
							queue: (receipt, input) => operations.lookup(receipt).pipe(Effect.flatMap((run) => run.prompt(textOf(input), "followUp"))),
						},
						support: "supported",
					},
					sessions: { implementation: { resume: operations.resume }, support: "supported" },
					steering: {
						implementation: {
							steer: (receipt, input) => operations.lookup(receipt).pipe(Effect.flatMap((run) => run.prompt(textOf(input), "steer"))),
						},
						support: "supported",
					},
					transcript: { reason: "no provider history reader is implemented", support: "unsupported" },
				},
				inspect: operations.inspect,
				reconcile: operations.reconcile,
				start: (request) => operations.open(request, undefined),
			};
		}),
	);
}
