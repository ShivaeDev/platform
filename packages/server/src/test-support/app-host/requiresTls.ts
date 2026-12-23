import { createServer } from "node:net";
import { Redacted } from "effect";
import { Migrator } from "effect/sql";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { io } from "#test/app-host/state.ts";
import { host } from "#test/app-host/story.ts";

const TLS_HANDSHAKE = 0x16;

function kindOf(chunk: Buffer | undefined) {
	if (chunk === undefined) {
		return "nothing";
	}
	return chunk[0] === TLS_HANDSHAKE ? "a TLS handshake" : "plain text";
}

// The server only negotiates: what the host says next shows whether it would ever speak in plain text.
async function negotiatingServer(answer: string) {
	const heard: Buffer[] = [];
	const server = createServer((socket) => {
		socket.on("error", () => socket.destroy());
		socket.once("data", () => {
			socket.write(answer);
			socket.once("data", (chunk) => {
				heard.push(chunk);
				socket.destroy();
			});
		});
	});
	await new Promise<void>((resolve) => {
		server.listen(0, "127.0.0.1", resolve);
	});
	const address = server.address();
	if (address === null || typeof address === "string") {
		throw new Error("Expected a TCP listener");
	}
	return { close: () => void server.close(), heard, port: address.port };
}

export function requiresTls(offers: "TLS" | "no TLS") {
	return host.trait("configured", `DATABASE_URL asks for sslmode=require at a server that offers ${offers}`, function* (state) {
		const { close, heard, port } = yield* io(() => negotiatingServer(offers === "TLS" ? "S" : "N"));
		state.cleanup.push(close);
		state.databaseHeard = () => kindOf(heard[0]);
		state.expectBootFailure = true;
		state.build = () =>
			appHost({
				config: { host: "127.0.0.1", port: 0 },
				group: Ping,
				handlers: pingHandlers,
				policy: "loopback",
				services: appDatabase({
					config: { databaseUrl: Redacted.make(`postgres://notes:hidden-password@127.0.0.1:${port}/notes?sslmode=require`) },
					migrations: { loader: Migrator.fromRecord({}) },
					postgresSettings: {},
				}),
			});
	});
}
