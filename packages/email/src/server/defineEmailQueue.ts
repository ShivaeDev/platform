import { Effect, type Schema } from "effect";
import { defineQueue, type JobPayloadSchema } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { type EmailLayout, type Letter, writeEmail } from "#server/letter.ts";
import { Mailer } from "#server/log-mailer/service.ts";

type Write<TSchema extends JobPayloadSchema, E, R> = (message: Schema.Schema.Type<TSchema>) => Effect.Effect<Letter, E, R>;

export function defineEmailQueue<const TSchema extends JobPayloadSchema, E, R, const TName extends string>(
	schema: TSchema,
	write: Write<TSchema, E, R>,
	{ layout, name }: { readonly layout?: EmailLayout | undefined; readonly name: TName },
) {
	const queue = defineQueue({ name, schema });
	const Jobs = makePgBoss(`@shivaedev/email/${name}`);
	const worker = queue.handle((message, job) =>
		Effect.gen(function* () {
			const email = yield* writeEmail(yield* write(message), layout);
			const mailer = yield* Mailer;
			yield* mailer.send(email, job.id);
		}),
	);
	return {
		enqueue: (message: Schema.Schema.Type<TSchema>) => Effect.flatMap(Jobs, (jobs) => jobs.enqueue(queue, message)),
		Jobs,
		queue,
		registration: {
			queues: [queue],
			services: Jobs.layer({ jobs: [queue] }),
			workers: Jobs.layer({ jobs: [worker] }),
		},
	};
}
