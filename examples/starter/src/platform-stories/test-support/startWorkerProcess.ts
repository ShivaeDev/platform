import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { DateTime, Effect, Queue, Redacted, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";

const WAITING = "Waiting for database migrations";

export const startWorkerProcess = Effect.fn("ReleaseStory.startWorkerProcess")(function* (release: string, clock: DateTime.Utc) {
	const database = yield* PostgresTestDatabase;
	const commands = yield* Queue.unbounded<string>();
	const child = yield* startCommand(
		process.execPath,
		[
			"--conditions=@shivaedev/source",
			fileURLToPath(import.meta.resolve("#platform-stories/test-support/workerProcess.ts")),
			String(DateTime.toEpochMillis(clock)),
		],
		{
			// The worker reports on descriptor 3 and reads nothing from it.
			channel: Stream.never,
			env: { "DATABASE_URL": Redacted.value(database.url), "NODE_ENV": "test", "RAILWAY_GIT_COMMIT_SHA": release },
			extendEnv: false,
			input: Stream.fromQueue(commands),
		},
	);
	const printed: string[] = [];
	const reports = yield* Queue.unbounded<string>();
	yield* Stream.merge(child.stdout, child.stderr).pipe(
		Stream.runForEach((line) => {
			printed.push(line);
			return line.includes(WAITING) ? Queue.offer(reports, WAITING) : Effect.void;
		}),
		Effect.forkScoped,
	);
	yield* child.channel.pipe(
		Stream.runForEach((report) => Queue.offer(reports, report)),
		Effect.forkScoped,
	);
	const ended = Effect.flatMap(child.exitCode, (code) =>
		Effect.die(`The ${release} worker ended with exit code ${code} before it answered\n${printed.join("\n")}`),
	);
	function reported(...expected: readonly string[]) {
		return Queue.take(reports).pipe(Effect.repeat({ until: (report) => expected.includes(report) }), Effect.raceFirst(ended));
	}
	let running = (yield* reported("started", WAITING)) === "started";
	return {
		exitCode: child.exitCode,
		kill: child.kill,
		timePasses: Effect.fnUntraced(function* (seconds: number, options: { readonly poll: boolean }) {
			if (!running) {
				yield* reported("started");
				running = true;
			}
			yield* Queue.offer(commands, `${JSON.stringify({ poll: options.poll, seconds })}\n`);
			yield* reported("time passed");
		}),
	};
}, Effect.provide(NodeServices.layer));
