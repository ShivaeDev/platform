import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { type Cause, Effect, Queue, Schema, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";

const Response = Schema.Union([
	Schema.Struct({ _tag: Schema.Literal("Ready") }),
	Schema.Struct({ _tag: Schema.Literal("Handled"), result: Schema.String }),
	Schema.Struct({ _tag: Schema.Literal("Failure"), message: Schema.String }),
]);
const decodeResponse = Schema.decodeUnknownEffect(Schema.fromJsonString(Response));

export const openWorker = Effect.fnUntraced(function* (databaseUrl: string) {
	const outgoing = yield* Queue.unbounded<string, Cause.Done>();
	const responses = yield* Queue.unbounded<typeof Response.Type, Error>();
	const child = yield* startCommand(
		process.execPath,
		[
			"--conditions=@shivaedev/source",
			join(dirname(fileURLToPath(import.meta.url)), "worker.ts"),
			JSON.stringify({ databaseUrl, schema: "automatic_jobs" }),
		],
		{ channel: Stream.fromQueue(outgoing) },
	);
	const failure: string[] = [];
	yield* Effect.forkScoped(Stream.runDrain(child.stdout));
	yield* Effect.forkScoped(Stream.runForEach(child.stderr, (line) => Effect.sync(() => failure.push(line))));
	yield* child.channel.pipe(
		Stream.mapEffect((line) => decodeResponse(line)),
		Stream.runForEach((response) => Queue.offer(responses, response)),
		Effect.andThen(child.exitCode),
		Effect.ignore,
		Effect.andThen(Effect.suspend(() => Queue.fail(responses, new Error(failure.join("\n") || "The worker exited")))),
		Effect.forkScoped,
	);
	function send(message: unknown) {
		return Queue.offer(outgoing, `${JSON.stringify(message)}\n`);
	}
	const next = Effect.fnUntraced(function* (tag: "Ready" | "Handled") {
		while (true) {
			const response = yield* Queue.take(responses);
			if (response._tag === "Failure") {
				return yield* Effect.fail(new Error(response.message));
			}
			if (response._tag === tag) {
				return response;
			}
		}
	});
	yield* Effect.tapError(next("Ready"), () => child.kill("SIGKILL"));
	// The worker disposes its runtime when asked to close, before the scope would stop it with a signal.
	yield* Effect.addFinalizer(() => Effect.ignore(send({ _tag: "Close" }).pipe(Effect.andThen(child.exitCode))));
	return {
		write: (id: number, title: string, rollback = false) =>
			send({ _tag: "Write", work: { id, rollback, title } }).pipe(
				Effect.andThen(next("Handled")),
				Effect.map((response) => (response._tag === "Handled" ? response.result : response._tag)),
			),
	};
}, Effect.provide(NodeServices.layer));
