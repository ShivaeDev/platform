import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { type Cause, Effect, Queue, Schema, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { type Configuration, type Message, Response } from "#test/postgres-example/processProtocol.ts";
import { recorded } from "#test/postgres-example/recorded.ts";

const decodeResponse = Schema.decodeUnknownSync(Schema.fromJsonString(Response));

export const startProcess = Effect.fnUntraced(function* (configuration: Configuration) {
	const outgoing = yield* Queue.unbounded<string, Cause.Done>();
	const child = yield* startCommand(
		process.execPath,
		["--conditions=@shivaedev/source", fileURLToPath(new URL("./process.ts", import.meta.url)), JSON.stringify(configuration)],
		{ channel: Stream.fromQueue(outgoing) },
	);
	const responses = recorded<Response>();
	const output: string[] = [];
	yield* Effect.forkScoped(Stream.runDrain(child.stdout));
	yield* Effect.forkScoped(Stream.runForEach(child.stderr, (line) => Effect.sync(() => output.push(line))));
	yield* child.channel.pipe(
		Stream.runForEach((line) =>
			Effect.sync(() => {
				const response = decodeResponse(line);
				if (response._tag === "Failure") {
					responses.fail(new Error(response.message));
				}
				responses.push(response);
			}),
		),
		Effect.andThen(child.exitCode),
		Effect.match({ onFailure: (failure) => failure.message, onSuccess: String }),
		Effect.flatMap((code) => Effect.sync(() => responses.fail(new Error(output.join("\n") || `Process exited with ${code}`)))),
		Effect.forkScoped,
	);
	function count(tag: Response["_tag"]) {
		return responses.items.filter((response) => response._tag === tag).length;
	}
	// Counting when asked, not when awaited, lets a caller act between the two and still see the answer the act caused.
	function next(tag: Response["_tag"]) {
		return Effect.sync(() => {
			const previous = count(tag);
			return Effect.promise(() => responses.when(() => count(tag) > previous));
		});
	}
	function post(message: typeof Message.Type) {
		return Effect.asVoid(Queue.offer(outgoing, `${JSON.stringify(message)}\n`));
	}
	function send(message: typeof Message.Type, answer: Response["_tag"]) {
		return Effect.flatMap(next(answer), (answered) => post(message).pipe(Effect.andThen(answered)));
	}
	const ready = yield* Effect.promise(() => responses.when(() => count("Ready") > 0)).pipe(
		Effect.andThen(() => {
			const found = responses.items.find((response) => response._tag === "Ready");
			return found?._tag === "Ready" ? Effect.succeed(found) : Effect.die(new Error("Process did not become ready"));
		}),
		Effect.onError(() => Effect.ignore(child.kill("SIGKILL"))),
	);
	// The process closes its server and worker when asked, before the scope would stop it with a signal.
	yield* Effect.addFinalizer(() => Effect.ignore(post({ _tag: "Close" }).pipe(Effect.andThen(child.exitCode))));
	return { next, post, responses, send, url: ready.url };
}, Effect.provide(NodeServices.layer));
