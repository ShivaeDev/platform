import { Effect } from "effect";
import { HttpServer } from "effect/http";
import { sendHostMessage, sendHostReady, waitForSignal } from "#host/adapters/process.ts";

export const awaitHostStart = waitForSignal("SIGUSR2", { type: "host-prepared" });

export const reportHostReady = HttpServer.HttpServer.pipe(Effect.flatMap((server) => sendHostReady(HttpServer.formatAddress(server.address))));

export function acknowledgeHostSignal(signal: NodeJS.Signals) {
	return sendHostMessage({ signal, type: "host-signal" }, "signal");
}
