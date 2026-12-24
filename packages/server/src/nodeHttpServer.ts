import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { type Duration, Effect, Layer } from "effect";
import { HttpServer } from "effect/http";
import { hostHttpServer } from "#adapters/hostHttpServer.ts";
import { hostHttpServices } from "#hostHttpServices.ts";

export function nodeHttpServer(
	host: string,
	config?: {
		readonly port?: number | undefined;
		readonly gracefulShutdownTimeout?: Duration.Input;
		readonly disablePreemptiveShutdown?: boolean;
		readonly maxBodySize?: number;
	},
) {
	return Layer.effect(
		HttpServer.HttpServer,
		Effect.gen(function* () {
			const options = {
				gracefulShutdownTimeout: config?.gracefulShutdownTimeout,
				websocket: {
					// Without a shared context ws sends messages below 1 KB as they are, which compressing would only delay.
					perMessageDeflate: { clientNoContextTakeover: true, serverNoContextTakeover: true },
					...(config?.maxBodySize === undefined ? {} : { maxPayload: config.maxBodySize }),
				},
				...(config?.disablePreemptiveShutdown === undefined ? {} : { disablePreemptiveShutdown: config.disablePreemptiveShutdown }),
			};
			return yield* NodeHttpServer.make(hostHttpServer, { ...options, host, port: config?.port });
		}),
	).pipe(Layer.provideMerge(hostHttpServices));
}
