import { createServer } from "node:net";
import { Deferred, Effect, Layer, Redacted } from "effect";
import { Migrator } from "effect/sql";
import { appDatabase } from "#appDatabase.ts";

const TLS_HANDSHAKE = 0x16;

function kindOf(chunk: Buffer | undefined) {
	if (chunk === undefined) {
		return "nothing";
	}
	return chunk[0] === TLS_HANDSHAKE ? "a TLS handshake" : "plain text";
}

// The server only negotiates: what the app says next shows whether it would ever speak in plain text.
export const databaseHears = Effect.fnUntraced(function* (offers: "TLS" | "no TLS") {
	const next = yield* Deferred.make<Buffer | undefined>();
	const server = createServer((socket) => {
		socket.on("error", () => socket.destroy());
		socket.on("close", () => Effect.runSync(Deferred.succeed(next, undefined)));
		socket.once("data", () => {
			socket.write(offers === "TLS" ? "S" : "N");
			socket.once("data", (chunk) => {
				Effect.runSync(Deferred.succeed(next, chunk));
				socket.destroy();
			});
		});
	});
	const port = yield* Effect.acquireRelease(
		Effect.callback<number>((resume) => {
			server.listen(0, "127.0.0.1", () => {
				const address = server.address();
				resume(Effect.succeed(typeof address === "object" && address !== null ? address.port : 0));
			});
		}),
		() => Effect.sync(() => server.close()),
	);
	const databaseUrl = Redacted.make(`postgres://notes:hidden-password@127.0.0.1:${port}/notes?sslmode=require`);
	yield* Effect.flip(
		Effect.scoped(Layer.build(appDatabase({ config: { databaseUrl }, migrations: { loader: Migrator.fromRecord({}) }, postgresSettings: {} }))),
	);
	return kindOf(yield* Deferred.await(next));
}, Effect.scoped);
