import process from "node:process";
import { fileURLToPath } from "node:url";
import { Deferred, Duration, Effect, Fiber, Option, Queue, Redacted, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";

export const deployChild = Effect.fn("Test.deployChild")(function* (
	kind: "worker" | "web" | "migrate",
	url: Redacted.Redacted<string>,
	port = 0,
	env: Record<string, string> = {},
	cwd?: string,
) {
	const target = new URL(Redacted.value(url));
	target.searchParams.set("application_name", `deploy_${kind}`);
	const entry = kind === "migrate" ? "../server/migrate.ts" : "./deployApplication.ts";
	const preload = fileURLToPath(new URL("./moduleLoads.ts", import.meta.url));
	const commands = yield* Queue.unbounded<string>();
	const passed = yield* Queue.unbounded<void>();
	const child = yield* startCommand(
		process.execPath,
		["--conditions=@shivaedev/source", "--import", preload, fileURLToPath(new URL(entry, import.meta.url)), kind],
		{
			// The child reports its address on descriptor 3 and reads nothing from it.
			channel: Stream.never,
			cwd,
			env: {
				"DATABASE_URL": target.toString(),
				"NODE_ENV": "test",
				...env,
				...(kind === "web" ? { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET, "PORT": String(port) } : {}),
			},
			extendEnv: false,
			input: Stream.fromQueue(commands),
		},
	);
	const stopped = yield* Deferred.make<void>();
	yield* child.exitCode.pipe(Effect.exit, Effect.andThen(Deferred.succeed(stopped, undefined)), Effect.forkScoped);
	const takingJobs = yield* Deferred.make<void, Error>();
	const waitingForSchema = yield* Deferred.make<void, Error>();
	const paused = yield* Deferred.make<void, Error>();
	const resumed = yield* Deferred.make<void, Error>();
	const logs: string[] = [];
	const errors: string[] = [];
	const output = yield* child.stdout.pipe(
		Stream.runForEach((line) =>
			Effect.gen(function* () {
				logs.push(line);
				if (line.includes("Story time passed")) {
					yield* Queue.offer(passed, undefined);
				}
				if (line.includes("Workers paused")) {
					yield* Deferred.succeed(paused, undefined);
				}
				if (line.includes("Workers resumed")) {
					yield* Deferred.succeed(resumed, undefined);
				}
				if (line.includes("Waiting for database migrations")) {
					yield* Deferred.succeed(waitingForSchema, undefined);
				}
				if (line.includes("Worker ready to take jobs")) {
					yield* Deferred.succeed(takingJobs, undefined);
				}
			}),
		),
		Effect.forkScoped,
	);
	const diagnostics = yield* child.stderr.pipe(
		Stream.runForEach((line) => Effect.sync(() => errors.push(line))),
		Effect.forkScoped,
	);
	const exited = Effect.all([child.exitCode, Fiber.join(output), Fiber.join(diagnostics)], { concurrency: "unbounded" });
	const failedToStart = exited.pipe(
		Effect.andThen(Effect.suspend(() => Effect.fail(new Error(`${kind} exited before starting\n${[...logs, ...errors].join("\n")}`)))),
	);
	const reported = child.channel.pipe(
		Stream.runHead,
		Effect.flatMap((address) => (Option.isSome(address) ? Effect.succeed(address.value) : failedToStart)),
	);
	return {
		errors,
		exitCode: exited.pipe(Effect.map(([code]) => code)),
		isRunning: Effect.map(Deferred.isDone(stopped), (done) => !done),
		kill: child.kill,
		logs,
		paused: Deferred.await(paused).pipe(Effect.timeout("20 seconds")),
		ready: Effect.raceFirst(reported, failedToStart).pipe(Effect.timeout("20 seconds")),
		resumed: Deferred.await(resumed).pipe(Effect.timeout("20 seconds")),
		takingJobs: Effect.raceFirst(Deferred.await(takingJobs), failedToStart).pipe(Effect.timeout("20 seconds")),
		timePasses: (duration: Duration.Input, options?: { readonly poll?: boolean }) =>
			Queue.offer(commands, `${JSON.stringify({ milliseconds: Duration.toMillis(duration), poll: options?.poll !== false })}\n`).pipe(
				Effect.andThen(Effect.raceFirst(Queue.take(passed), failedToStart)),
				Effect.timeout("20 seconds"),
			),
		waitingForSchema: Effect.raceFirst(Deferred.await(waitingForSchema), failedToStart).pipe(Effect.timeout("20 seconds")),
	};
});
