import { Effect } from "effect";
import { defineQueue, type JobPayloadSchema } from "@shivaedev/jobs/server/definition.ts";
import { type Letter, writeEmail } from "#server/letter.ts";
import { Mailer } from "#server/log-mailer/service.ts";

type Write<TSchema extends JobPayloadSchema, E, R> = (message: TSchema["Type"]) => Effect.Effect<Letter, E, R>;

export function defineEmailQueue<const TSchema extends JobPayloadSchema, E, R, const TName extends string>(
	schema: TSchema,
	write: Write<TSchema, E, R>,
	{ name }: { readonly name: TName },
) {
	const queue = defineQueue({ name, schema });
	const worker = queue.handle((message, job) =>
		Effect.gen(function* () {
			const email = yield* writeEmail(yield* write(message));
			const mailer = yield* Mailer;
			yield* mailer.send(email, job.id);
		}),
	);
	return {
		enqueue: queue.enqueue,
		queue,
		registration: { jobs: [worker] },
	};
}
