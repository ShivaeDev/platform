import { Effect, type Schema } from "effect";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import type { PgBossError, PgBossPayloadError } from "@shivaedev/jobs/server/error.ts";
import { JobsPayloadInvalid, JobsUnavailable } from "#jobs/schemas.ts";

type Declared<E> = E extends Schema.SchemaError
	? BadRequest
	: E extends PgBossPayloadError
		? JobsPayloadInvalid
		: E extends PgBossError
			? JobsUnavailable
			: never;

export function jobsFailures<A, E extends PgBossError | PgBossPayloadError | Schema.SchemaError, R>(
	effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, Declared<E>, R>;
export function jobsFailures<A, R>(
	effect: Effect.Effect<A, PgBossError | PgBossPayloadError | Schema.SchemaError, R>,
): Effect.Effect<A, BadRequest | JobsPayloadInvalid | JobsUnavailable, R> {
	return effect.pipe(
		Effect.mapError((error) => {
			switch (error._tag) {
				case "SchemaError":
					return new BadRequest({ message: "This page of jobs could not be read. Open the jobs page again." });
				case "PgBossPayloadError":
					return new JobsPayloadInvalid({ queue: error.queue });
				case "PgBossError":
					return new JobsUnavailable({ operation: error.operation });
			}
		}),
	);
}
