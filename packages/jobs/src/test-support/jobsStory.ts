import { Context, Effect, Layer, Option, type Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { JobInsert } from "pg-boss";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { QueueDefinition } from "#server/definition.ts";
import type { JobState } from "#server/job.ts";
import { type Engine, makeEngine, type Registration, type StartOptions, type StoryPayload } from "#test/engine.ts";
import { sharedJobsLayer, testDatabase } from "#test/layer.ts";
import { readouts } from "#test/readouts.ts";
import { schemaVerbs } from "#test/schemaVerbs.ts";
import { type Enqueue, verbs } from "#test/verbs.ts";

export const jobsStory = storyKit({
	clock: "test",
	create: () => makeEngine,
	inspect: ({ attempts, jobs, logs }) => ({ attempts, jobs, logs: [...logs].map(([name, { logs: lines }]) => [name, lines]) }),
	layer: sharedJobsLayer,
	name: "jobs runtimes over a real PostgreSQL database",
	runIf: testDatabase,
	stages: ["given"],
	verbs: (engine) => ({ ...verbs(engine), ...readouts(engine), ...schemaVerbs }),
});

type Verbs = ReturnType<typeof verbs>;

function given<E, R>(line: string, apply: (verbs: Verbs, engine: Engine) => Effect.Effect<unknown, E, R>, answered?: unknown) {
	return jobsStory.trait("given", line, (engine) =>
		Effect.flatMap(apply(verbs(engine), engine), (answer) =>
			answered === undefined || answer === answered ? Effect.void : Effect.die(new Error(`${line}: ${String(answer)}`)),
		),
	);
}

export function running(name: string, jobs: readonly Registration[] = [], options?: StartOptions) {
	return given(`${name} runs the jobs runtime`, ({ start }) => start(name, jobs, options), "started");
}

export function stopped(name: string) {
	return given(`${name} has stopped`, ({ stop }) => stop(name));
}

export function enqueued<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	{ by = "app", ...options }: Enqueue & { readonly by?: string },
) {
	return given(`${by} enqueued ${options.as}`, ({ enqueue }) => enqueue(by, queue, payload, options), options.as);
}

export function enqueuedEarlier<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	{ schema, ...options }: Enqueue & Pick<StartOptions, "schema">,
) {
	const by = "a producer that has stopped since";
	return jobsStory.traits(
		running(by, [queue], schema === undefined ? {} : { schema }),
		given(
			`${by}, and has no SQL client of its own, enqueued ${options.as}`,
			({ enqueue }) =>
				Effect.updateContext(enqueue(by, queue, payload, options), (own: Context.Context<never>) => Context.omit(SqlClient.SqlClient)(own)),
			options.as,
		),
		stopped(by),
	);
}

export function reached(as: string, state: JobState) {
	return given(`${as} is ${state}`, ({ untilJob }) => untilJob(as, state));
}

export function waiting(gate: string) {
	return given(`a job waits for ${gate}`, ({ untilWaiting }) => untilWaiting(gate));
}

export function storedTogether<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	rows: readonly (JobInsert<TPayload["Encoded"]> & { readonly as: string })[],
) {
	return given(`pg-boss already stores ${rows.length} jobs in ${queue.name}`, (_verbs, { admin, jobs }) =>
		Effect.flatMap(admin, (client) =>
			Effect.promise(async () => {
				for (const deadLetter of new Set(rows.flatMap((row) => row.deadLetter ?? []))) {
					await client.createQueue(deadLetter);
				}
				await client.createQueue(queue.name, queue.queueOptions);
				const ids = await client.insert(
					queue.name,
					rows.map(({ as: _, ...row }) => row),
					{ returnId: true },
				);
				rows.forEach(({ as }, index) => jobs.set(as, { id: ids?.[index] ?? "", queue }));
			}),
		),
	);
}

export function releaseHeld(by: "this deployment" | "another deployment") {
	return given(`${by} holds the database release`, ({ release }, engine) =>
		Effect.flatMap(Layer.build(WorkerRelease.layer), (context) => {
			engine.release = Option.some(WorkerRelease.of(context.mapUnsafe.get(WorkerRelease.key)));
			return release(by === "this deployment");
		}),
	);
}

export interface Holdings {
	readonly active: number;
	readonly failed: number;
	readonly later: number;
	readonly ready: number;
}

export function holds({ name }: Pick<QueueDefinition, "name">, { active, failed, later, ready }: Holdings) {
	return given(`${name} has ${failed} failed, ${active} active, ${ready} ready and ${later} later jobs`, (_verbs, { admin }) =>
		Effect.flatMap(admin, (client) =>
			Effect.promise(async () => {
				function sends(count: number, options = {}) {
					return client.insert(
						name,
						Array.from({ length: count }, () => ({ data: {}, ...options })),
					);
				}
				await sends(failed);
				await client.fail(
					name,
					(await client.fetch(name, { batchSize: failed })).map(({ id }) => id),
					new Error("Rejected"),
				);
				await sends(active);
				await client.fetch(name, { batchSize: active });
				await sends(ready);
				await sends(later, { startAfter: 3600 });
			}),
		),
	);
}
