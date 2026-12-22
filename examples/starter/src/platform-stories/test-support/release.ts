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
import { signedInVisitor } from "#test-support/visitor.ts";

const migrates = Effect.fn("ReleaseStory.migrates")(function* (release: string) {
	const { url } = yield* PostgresTestDatabase;
	const environment = ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "RAILWAY_GIT_COMMIT_SHA": release } }));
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
		function workerOf(name: string) {
			const worker = engine.workers.get(name);
			if (worker === undefined) {
				throw new Error(`The ${name} worker has not started`);
			}
			return worker;
		}
		const alicesNotes = engine.notes("alice", story.tell);
		const workerStarts = Effect.fn("ReleaseStory.workerStarts")(function* (release: string) {
			story.tell(`the ${release} worker starts`);
			engine.workers.set(release, yield* startWorkerProcess(release, clock));
		});
		return {
			alicesNotes,
			countedWords: Effect.fn("ReleaseStory.countedWords")(function* ({ id, title }: Note) {
				story.tell(`alice watches ${JSON.stringify(title)} until its words are counted`);
				const counted = yield* engine.live.note(id).pipe(
					Stream.filter(({ wordCount }) => wordCount !== null),
					Stream.runHead,
				);
				return Option.getOrThrow(counted).wordCount;
			}),
			migrates: (release: string) => {
				story.tell(`release ${release} migrates the database`);
				return migrates(release);
			},
			secondsPass: Effect.fn("ReleaseStory.secondsPass")(function* (seconds: number, ...names: readonly string[]) {
				story.tell(`${seconds} seconds pass for the ${names.join(" and the ")} worker`);
				for (const name of names) {
					// A stopping worker still sends its heartbeat, and its poll waits for the note it is counting.
					yield* workerOf(name).timePasses(seconds, { poll: !engine.stopping.has(name) });
				}
			}),
			workerExit: (release: string) => workerOf(release).exitCode,
			workerFinishesItsNote: Effect.fn("ReleaseStory.workerFinishesItsNote")(function* () {
				story.tell("the worker can finish the note it is counting");
				yield* engine.lock?.release ?? Effect.die("Call workerStartsCounting first");
			}),
			workerIsKilled: (release: string) => {
				story.tell(`the ${release} worker is killed`);
				return workerOf(release).kill("SIGKILL");
			},
			workerIsToldToStop: (release: string) => {
				story.tell(`the ${release} worker receives SIGTERM`);
				engine.stopping.add(release);
				return Effect.forkScoped(workerOf(release).kill());
			},
			workerStarts,
			workerStartsCounting: Effect.fn("ReleaseStory.workerStartsCounting")(function* (release: string, title: string) {
				const note = yield* alicesNotes.create(title);
				engine.lock = yield* lockNote(note.id);
				yield* workerStarts(release);
				yield* waitForBlockedSessions(engine.lock.holder, { within: "15 seconds" });
				story.tell(`the ${release} worker is in the middle of counting ${JSON.stringify(title)}`);
				return note;
			}),
		};
	},
});

export function released(name: string) {
	return release.trait("release", `release ${name} has migrated the database`, () => migrates(name));
}
