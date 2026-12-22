import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { ConfigProvider, DateTime, Effect, Option, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Note } from "#modules/notes/model.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { liveNotes } from "#platform-stories/test-support/liveNotes.ts";
import { startWorkerProcess } from "#platform-stories/test-support/startWorkerProcess.ts";
import { migrateDatabase } from "#server/migrateDatabase.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";

const migrates = Effect.fn("ReleaseStory.migrates")(function* (version: string) {
	const { url } = yield* PostgresTestDatabase;
	const environment = ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "RAILWAY_GIT_COMMIT_SHA": version } }));
	yield* migrateDatabase(url).pipe(Effect.scoped, Effect.provide([NodeCrypto.layer, environment]));
});

// A row lock keeps the worker in the middle of counting one note.
const lockNote = Effect.fn("ReleaseStory.lockNote")(function* (id: number) {
	const connection = yield* (yield* SqlClient.SqlClient).reserve;
	yield* Effect.acquireRelease(connection.executeRaw("begin", []), () => connection.executeRaw("rollback", []).pipe(Effect.orDie));
	const [holder]: readonly { readonly pid: number }[] = yield* connection.executeUnprepared("select pg_backend_pid() as pid", [], undefined);
	yield* connection.executeRaw("select id from notes where id = $1 for update", [id]);
	return { holder: holder?.pid ?? 0, release: connection.executeRaw("rollback", []) };
});

const clock = Effect.runSync(DateTime.now);

export const release = storyKit({
	around: withIsolatedDatabase,
	clock,
	*create() {
		const host = yield* startHost();
		const alice = yield* signedInVisitor(host, "alice");
		const engine: {
			readonly live: Effect.Success<ReturnType<typeof liveNotes>>;
			lock: Effect.Success<ReturnType<typeof lockNote>> | undefined;
			readonly notes: Effect.Success<ReturnType<typeof notesRequests>>;
			readonly stopping: Set<string>;
			readonly workers: Map<string, Effect.Success<ReturnType<typeof startWorkerProcess>>>;
		} = { live: yield* liveNotes(alice), lock: undefined, notes: yield* notesRequests(alice), stopping: new Set(), workers: new Map() };
		return engine;
	},
	inspect: ({ workers }) => ({ workers: [...workers.keys()] }),
	layer: postgres,
	name: "release",
	runIf: testDatabase,
	stages: ["release"],
	verbs: (engine, story) => {
		function workerOf(version: string) {
			const worker = engine.workers.get(version);
			if (worker === undefined) {
				throw new Error(`The ${version} worker has not started`);
			}
			return worker;
		}
		const alicesNotes = engine.notes("alice", story.tell);
		const workerStarts = Effect.fn("ReleaseStory.workerStarts")(function* (version: string) {
			story.tell(`the ${version} worker starts`);
			engine.workers.set(version, yield* startWorkerProcess(version, clock));
		});
		return {
			alicesNotes,
			countedNote: Effect.fn("ReleaseStory.countedNote")(function* ({ id, title }: Note) {
				story.tell(`alice watches ${JSON.stringify(title)} until its words are counted`);
				const counted = yield* engine.live.note(id).pipe(
					Stream.filter(({ wordCount }) => wordCount !== null),
					Stream.runHead,
				);
				return Option.getOrThrow(counted);
			}),
			migrates: (version: string) => {
				story.tell(`release ${version} migrates the database`);
				return migrates(version);
			},
			secondsPass: Effect.fn("ReleaseStory.secondsPass")(function* (seconds: number, ...names: readonly string[]) {
				story.tell(`${seconds} seconds pass for the ${names.join(" and the ")} worker`);
				for (const name of names) {
					// A stopping worker still sends its heartbeat, and its poll waits for the note it is counting.
					yield* workerOf(name).timePasses(seconds, { poll: !engine.stopping.has(name) });
				}
			}),
			workerExit: (version: string) => workerOf(version).exitCode,
			workerFinishesItsNote: Effect.fn("ReleaseStory.workerFinishesItsNote")(function* () {
				story.tell("the worker can finish the note it is counting");
				yield* engine.lock?.release ?? Effect.die("Call workerStartsCounting first");
			}),
			workerIsKilled: (version: string) => {
				story.tell(`the ${version} worker is killed`);
				return workerOf(version).kill("SIGKILL");
			},
			workerIsToldToStop: (version: string) => {
				story.tell(`the ${version} worker receives SIGTERM`);
				engine.stopping.add(version);
				return Effect.forkScoped(workerOf(version).kill());
			},
			workerStarts,
			workerStartsCounting: Effect.fn("ReleaseStory.workerStartsCounting")(function* (version: string, title: string) {
				const note = yield* alicesNotes.create(title);
				engine.lock = yield* lockNote(note.id);
				yield* workerStarts(version);
				yield* waitForBlockedSessions(engine.lock.holder, { within: "15 seconds" });
				story.tell(`the ${version} worker is in the middle of counting ${JSON.stringify(title)}`);
				return note;
			}),
		};
	},
});

export function released(name: string) {
	return release.trait("release", `release ${name} has migrated the database`, () => migrates(name));
}
