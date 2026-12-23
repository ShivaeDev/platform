import { Deferred, Effect, Exit, Fiber, Option, Redacted, Scope } from "effect";
import { SqlClient } from "effect/sql";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import {
	HostJobs,
	type HostOptions,
	type Job,
	jobOf,
	RELEASE_CHECK,
	type RunningHost,
	type State,
	startHost,
	Work,
} from "#test/app-host/startReleased.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

// pg-boss and the host log a line as several arguments, which a reader sees joined by spaces.
function lineOf({ message }: RecordedLog) {
	return (Array.isArray(message) ? message : [message]).map(String).join(" ");
}

function linesOf(host: RunningHost, prefix: string) {
	return host.logs.logs.map(lineOf).filter((line) => line.startsWith(prefix));
}

function hostOf(state: State, release: string) {
	const host = state.hosts.get(release);
	if (host === undefined) {
		throw new Error(`The ${release} host has not started`);
	}
	return host;
}

function untilLine(host: RunningHost, start: string, name: string) {
	return host.logs.untilLogged((log) => lineOf(log).startsWith(start), { name, timeout: "10 seconds" }).pipe(Effect.orDie);
}

// A host registers its workers in the background, and a story that lets a release check pass right after the start needs its row.
function untilRegistered(release: string) {
	return Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const rows = sql`select process_id from effect_sql_migrations_workers where release = ${release}`;
		yield* observeUntil(rows, ({ length }) => length > 0, `the ${release} host to register its worker`);
	}).pipe(Effect.orDie);
}

const enqueue = Effect.fnUntraced(function* (state: State, release: string, id: string, held: boolean) {
	const job: Job = {
		finished: yield* Deferred.make<string>(),
		started: yield* Deferred.make<string>(),
		...(held ? { gate: yield* Deferred.make<void>() } : {}),
	};
	state.jobs.set(id, job);
	yield* HostJobs.use((jobs) => jobs.enqueue(Work, { id })).pipe(Effect.provideContext(hostOf(state, release).context), Effect.orDie);
	return job;
});

export const releasedJobs = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<State, never, PostgresTestDatabase> {
		const { url } = yield* PostgresTestDatabase;
		return { databaseUrl: Redacted.value(url), hosts: new Map(), jobs: new Map(), lifecycle: [] };
	},
	layer: postgres,
	name: "jobs in the application host",
	runIf: testDatabase,
	stages: ["hosts"],
	verbs: (state, story) => ({
		connectionBreaksAtNextStart: (release: string) => {
			story.tell(`the ${release} host loses its connection to the database once, when it starts its workers`);
			return Effect.sync(() => {
				hostOf(state, release).connection.breaksAtNextStart = true;
			});
		},
		databaseGoesAway: (release: string) => {
			story.tell(`the database goes away and stays away until the ${release} host stops its workers`);
			return Effect.suspend(() => {
				hostOf(state, release).connection.setReachable(false);
				return untilLine(hostOf(state, release), "Workers paused", `the ${release} host stops its workers`);
			});
		},
		databaseIsBack: (release: string) => {
			story.tell(`the database is back, and the ${release} host starts its workers again`);
			return Effect.suspend(() => {
				hostOf(state, release).connection.setReachable(true);
				return untilLine(hostOf(state, release), "Workers resumed", `the ${release} host starts its workers again`);
			});
		},
		heldJobFinishes: (id: string) => {
			story.tell(`${id} is let go and finishes`);
			return Effect.gen(function* () {
				const gate = jobOf(state, id).gate;
				if (gate === undefined) {
					return yield* Effect.die(new Error(`${id} is not held`));
				}
				yield* Deferred.succeed(gate, undefined);
				yield* Deferred.await(jobOf(state, id).finished);
			});
		},
		hostDisposal: (release: string) =>
			Effect.suspend(() => {
				const disposal = hostOf(state, release).disposal;
				return disposal === undefined ? Effect.succeed("not disposing") : Effect.as(Fiber.join(disposal), "disposed");
			}),
		hostFails: (release: string) => {
			story.tell(`the ${release} host fails and closes`);
			return Effect.suspend(() => Scope.close(hostOf(state, release).scope, Exit.die(new Error("The host failed"))));
		},
		hostIsDisposed: (release: string) => {
			story.tell(`the ${release} host is disposed and starts draining its worker`);
			return Effect.gen(function* () {
				const host = hostOf(state, release);
				host.disposal = yield* Scope.close(host.scope, Exit.void).pipe(
					Effect.andThen(
						Effect.sync(() => {
							state.lifecycle.push(`the ${release} host disposed`);
						}),
					),
					Effect.forkDetach,
				);
				yield* Deferred.await(host.drains);
			});
		},
		hostStarts: (release: string, options: HostOptions = {}) => {
			story.tell(
				`a host of release ${release} starts in ${options.mode ?? "migrate"} mode${options.runsJobs === false ? " with only the queue definition" : " with a queue worker"}`,
			);
			return startHost(state, release, options).pipe(Effect.andThen(options.runsJobs === false ? Effect.void : untilRegistered(release)));
		},
		httpAnswer: (release: string) =>
			Effect.tryPromise(() => fetch(`${hostOf(state, release).url}/health`)).pipe(
				Effect.match({ onFailure: () => "refuses connections", onSuccess: (response) => (response.ok ? "answers" : `answers ${response.status}`) }),
			),
		jobIsEnqueued: (release: string, id: string) => {
			story.tell(`the ${release} host enqueues ${id}`);
			return Effect.asVoid(enqueue(state, release, id, false));
		},
		jobRanOn: (id: string) =>
			Deferred.await(jobOf(state, id).finished).pipe(
				Effect.timeoutOrElse({ duration: "10 seconds", orElse: () => Effect.die(new Error(`${id} never ran`)) }),
			),
		jobRunsHeld: (release: string, id: string) => {
			story.tell(`${id} is enqueued and held in its handler`);
			return Effect.gen(function* () {
				const job = yield* enqueue(state, release, id, true);
				return yield* Deferred.await(job.started);
			});
		},
		jobState: (id: string) =>
			Effect.gen(function* () {
				const job = jobOf(state, id);
				const finished = yield* Deferred.poll(job.finished);
				if (Option.isSome(finished)) {
					return `ran on ${yield* finished.value}`;
				}
				const started = yield* Deferred.poll(job.started);
				return Option.isSome(started) ? `running on ${yield* started.value}` : "waiting";
			}),
		lifecycle: () => Effect.sync(() => [...state.lifecycle]),
		readinessLines: (release: string) => Effect.sync(() => linesOf(hostOf(state, release), "Worker ")),
		readinessOnceTakingJobs: (release: string) =>
			Effect.suspend(() => {
				const host = hostOf(state, release);
				return Effect.andThen(
					untilLine(host, "Worker ready to take jobs", `the ${release} host takes jobs`),
					Effect.sync(() => linesOf(host, "Worker ")),
				);
			}),
		releaseCheckCompletes: (release: string) =>
			Effect.suspend(() => {
				const check = hostOf(state, release).releaseCheck;
				return check === undefined ? Effect.die(new Error(`No release check of the ${release} host is running`)) : Fiber.join(check);
			}),
		releaseCheckPasses: (release: string) => {
			story.tell(`a release check interval passes for the ${release} host`);
			return Effect.suspend(() => hostOf(state, release).time.timePasses(RELEASE_CHECK));
		},
		releaseCheckStarts: (release: string) => {
			story.tell(`a release check interval passes for the ${release} host, which starts draining its worker`);
			return Effect.gen(function* () {
				const host = hostOf(state, release);
				host.releaseCheck = yield* Effect.forkScoped(host.time.timePasses(RELEASE_CHECK));
				yield* Deferred.await(host.drains);
			});
		},
		releaseLines: (release: string) => Effect.sync(() => linesOf(hostOf(state, release), "Workers")),
		workingQueues: (release: string) =>
			Effect.sync(() => [...new Set((hostOf(state, release).client()?.getWipData?.() ?? []).map((worker) => worker.name))]),
	}),
});
