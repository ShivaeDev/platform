import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { type Duration, Layer } from "effect";
import { HttpServer } from "effect/http";
import { hostHttpServer } from "#adapters/hostHttpServer.ts";
import { LeanWebSocket } from "#adapters/LeanWebSocket.ts";
import { hostHttpServices } from "#hostHttpServices.ts";

interface Listener {
	readonly gracefulShutdownTimeout?: Duration.Input | undefined;
	readonly maxBodySize: number;
	readonly port: number;
}

export function nodeHttpServer(host: string, { gracefulShutdownTimeout, maxBodySize, port }: Listener) {
	return Layer.effect(
		HttpServer.HttpServer,
		NodeHttpServer.make(hostHttpServer, {
			gracefulShutdownTimeout,
			host,
			port,
			// Without a shared context ws sends messages below 1 KB as they are, which compressing would only delay.
			websocket: {
				maxPayload: maxBodySize,
				perMessageDeflate: { clientNoContextTakeover: true, serverNoContextTakeover: true },
				WebSocket: LeanWebSocket,
			},
		}),
	).pipe(Layer.provideMerge(hostHttpServices));
}
