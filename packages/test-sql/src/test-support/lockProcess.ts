import process from "node:process";
import { fileURLToPath } from "node:url";
import { type Cause, Console, Deferred, Effect, Queue, Redacted, Schema, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";

export const lockProcess = Effect.fn("LockStory.lockProcess")(function* (url: Redacted.Redacted<string>, key: string, applicationName: string) {
	const target = new URL(Redacted.value(url));
	target.searchParams.set("application_name", applicationName);
	const outgoing = yield* Queue.unbounded<string, Cause.Done>();
	const child = yield* startCommand(
		process.execPath,
		["--conditions=@shivaedev/source", fileURLToPath(new URL("./lockProcessChild.ts", import.meta.url))],
		{ channel: Stream.fromQueue(outgoing), env: { "DATABASE_URL": target.toString(), "LOCK_KEY": key } },
	);
	yield* Effect.forkScoped(Stream.runDrain(child.stdout));
	yield* Effect.forkScoped(Stream.runForEach(child.stderr, (line) => Console.error(line)));
	const announced = yield* Deferred.make<string, unknown>();
	yield* Effect.forkScoped(
		child.channel.pipe(
			Stream.runForEach((line) => Deferred.succeed(announced, line)),
			Effect.andThen(child.exitCode),
			Effect.matchEffect({
				onFailure: (cause) => Deferred.fail(announced, cause),
				onSuccess: (code) => Deferred.fail(announced, new Error(`Lock process exited with code ${code}`)),
			}),
		),
	);
	const pid = yield* Deferred.await(announced).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.NumberFromString)), Effect.timeout("5 seconds"));
	return { pid, take: Effect.asVoid(Queue.offer(outgoing, "take\n")) };
});
