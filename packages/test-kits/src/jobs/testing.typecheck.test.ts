import { Context, Effect, Schema, SchemaGetter } from "effect";
import { expectTypeOf } from "vitest";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import type { PgBossError, PgBossPayloadError } from "@shivaedev/jobs/server/error.ts";
import type { Job } from "@shivaedev/jobs/server/job.ts";
import type { JobsCrashed } from "#jobs/JobsCrashed.ts";
import type { PgBossWaitError } from "#jobs/PgBossWaitError.ts";
import { makePgBossTesting } from "#jobs/testing.ts";

class DecodeDependency extends Context.Service<DecodeDependency, number>()("@shivaedev/test-kits/test/DecodeDependency") {}

const queue = defineQueue({
	name: "decoded-readout",
	schema: Schema.Struct({
		id: Schema.NumberFromString,
		label: Schema.String.pipe(
			Schema.decodeTo(Schema.String, {
				decode: SchemaGetter.checkEffect(() => Effect.as(DecodeDependency, true)),
				encode: SchemaGetter.passthrough(),
			}),
		),
	}),
});
const testing = makePgBossTesting();
const readout = testing.jobs(queue);
expectTypeOf<Effect.Services<typeof readout>>().toEqualTypeOf<DecodeDependency>();
expectTypeOf<Effect.Error<typeof readout>>().toEqualTypeOf<PgBossError | PgBossPayloadError>();
expectTypeOf<Effect.Success<typeof readout>>().toEqualTypeOf<Job<{ readonly id: number; readonly label: string }>[]>();

const emptyReadout = testing.jobs({ name: "scheduled", schema: Schema.Null });
expectTypeOf<Effect.Success<typeof emptyReadout>>().toEqualTypeOf<Job<null>[]>();
expectTypeOf<Effect.Services<typeof emptyReadout>>().toEqualTypeOf<never>();

const run = testing.runUntilIdle();
expectTypeOf<Effect.Success<typeof run>>().toEqualTypeOf<void>();
expectTypeOf<Effect.Error<typeof run>>().toEqualTypeOf<JobsCrashed | PgBossError | PgBossWaitError>();
