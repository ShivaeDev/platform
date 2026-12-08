import process from "node:process";
import { Deferred, Effect, Logger, Schema } from "effect";
import { parentChannel } from "#test/parentChannel.ts";
import { Rejected } from "#test/postgres-example/contract.ts";
import { Configuration, Message, type Response } from "#test/postgres-example/processProtocol.ts";
import { startServer } from "#test/postgres-example/server.ts";
import { startWorker } from "#test/postgres-example/startWorker.ts";

const parent = parentChannel();
const decodeMessage = Schema.decodeUnknownSync(Schema.fromJsonString(Message));
function send(response: Response) {
	parent.send(response);
}
const config = Schema.decodeUnknownSync(Schema.fromJsonString(Configuration))(process.argv[2]);
let reject = false;
let held = false;
const released = Effect.runSync(Deferred.make<void>());
const server =
	config.role === "server"
		? await startServer(config.databaseUrl, {
				...config,
				beforeCommit: Effect.gen(function* () {
					if (held) {
						send({ _tag: "Entered" });
						yield* Deferred.await(released);
						held = false;
					}
					if (!reject) {
						return;
					}
					reject = false;
					return yield* new Rejected();
				}),
				keepTables: true,
				logger: Logger.make((options) => {
					const log = Logger.formatStructured.log(options);
					send({ _tag: "Log", annotations: log.annotations, level: options.logLevel, message: options.message });
				}),
			})
		: undefined;
const worker = config.role === "worker" ? startWorker(config, () => send({ _tag: "Handled" })) : undefined;
await worker?.ready();
parent.onLine((line) => {
	const message = decodeMessage(line);
	async function handle() {
		switch (message._tag) {
			case "Close":
				await server?.close();
				await worker?.close();
				await parent.close();
				break;
			case "Hold":
				held = true;
				send({ _tag: "Held" });
				break;
			case "Release":
				Effect.runSync(Deferred.succeed(released, undefined));
				break;
			case "Reject":
				reject = true;
				send({ _tag: "Rejected" });
				break;
			case "Enqueue":
				await worker?.enqueue(message.order);
				send({ _tag: "Enqueued" });
		}
	}
	void handle().catch((error: unknown) => send({ _tag: "Failure", message: String(error) }));
});
send({ _tag: "Ready", url: server?.url ?? "" });
