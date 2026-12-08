import process from "node:process";
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Effect, Layer, ManagedRuntime, Redacted, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss, pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { appDatabase } from "@shivaedev/server/appDatabase.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { migrations, repository } from "#test/automatic/feature.ts";
import { parentChannel } from "#test/parentChannel.ts";

const Configuration = Schema.Struct({ databaseUrl: Schema.String, schema: Schema.String });
const config = Schema.decodeUnknownSync(Schema.fromJsonString(Configuration))(process.argv[2]);
const Work = Schema.Struct({ id: Schema.Number, rollback: Schema.Boolean, title: Schema.String });
const Message = Schema.Union([Schema.Struct({ _tag: Schema.Literal("Close") }), Schema.Struct({ _tag: Schema.Literal("Write"), work: Work })]);
const decodeMessage = Schema.decodeUnknownSync(Schema.fromJsonString(Message));
const parent = parentChannel();
const queue = defineQueue({ name: "rename-note", schema: Work, worker: { pollingIntervalSeconds: 0.5 } });
const Jobs = makePgBoss("automatic/Jobs");
const runtime = ManagedRuntime.make(
	Jobs.layer({
		jobs: [
			queue.handle((work) =>
				Effect.gen(function* () {
					const rows = yield* repository;
					const result = yield* rows
						.update({ id: work.id, title: work.title })
						.pipe(Effect.andThen(work.rollback ? Effect.fail("rollback") : Effect.void), transact(), Effect.result);
					parent.send({ _tag: "Handled", result: result._tag });
				}),
			),
		],
	})
		.pipe(Layer.provide(pgBossLayer({ connectionString: Redacted.make(config.databaseUrl), schema: config.schema })))
		.pipe(
			Layer.provideMerge(
				appDatabase({
					config: { applicationName: "automatic-worker", databaseUrl: Redacted.make(config.databaseUrl) },
					migrations: { ...migrations, mode: "check" },
					postgresSettings: {},
				}),
			),
		)
		.pipe(Layer.provide(NodeCrypto.layer)),
);
await runtime.runPromise(Jobs);
parent.onLine((line) => {
	const input = decodeMessage(line);
	async function handle() {
		if (input._tag === "Close") {
			await runtime.dispose();
			await parent.close();
		} else {
			await runtime.runPromise(Jobs.use((jobs) => jobs.enqueue(queue, input.work)));
		}
	}
	void handle().catch((error: unknown) => parent.send({ _tag: "Failure", message: String(error) }));
});
parent.send({ _tag: "Ready" });
