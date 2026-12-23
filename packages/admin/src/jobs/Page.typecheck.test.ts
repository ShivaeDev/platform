import { Context, Effect, type Layer, type Option, Schema, SchemaGetter } from "effect";
import type { RpcGroup } from "effect/rpc";
import { expectTypeOf } from "vitest";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { JobFailure } from "@shivaedev/jobs/JobFailure.ts";
import type { JobState } from "@shivaedev/jobs/server/job.ts";
import type { PgBoss } from "@shivaedev/jobs/server/PgBoss.ts";
import { Jobs } from "#Jobs.ts";
import type { JobsEntry } from "#jobs/entry.ts";
import type { JobsPage } from "#jobs/Page.ts";
import type { JobsRow } from "#jobs/Row.ts";
import type { AppQueues } from "#server/AppQueues.ts";
import { adminPages } from "#server/adminPages.ts";
import type { RegisteredQueues } from "#server/RegisteredQueues.ts";

class DecodePayload extends Context.Service<DecodePayload, string>()("@shivaedev/admin/test/DecodePayload") {}
const Decoded = Schema.Struct({
	id: Schema.String.pipe(
		Schema.decodeTo(Schema.String, {
			decode: SchemaGetter.checkEffect(() => Effect.as(DecodePayload, true)),
			encode: SchemaGetter.passthrough(),
		}),
	),
});
expectTypeOf<{ readonly name: "sync"; readonly schema: Schema.Struct<{ readonly count: Schema.NumberFromString }> }>().toExtend<JobsEntry>();
// The page reads the payloads of every queue, and nothing could give it a service that only one queue's schema needs.
expectTypeOf<{ readonly name: "mail"; readonly schema: typeof Decoded }>().not.toExtend<JobsEntry>();
expectTypeOf<Layer.Services<typeof RegisteredQueues.layer>>().toEqualTypeOf<AppQueues | PgBoss>();

const registration = adminPages(Jobs);
expectTypeOf<Layer.Services<typeof registration.handlers>>().toEqualTypeOf<RegisteredQueues | SessionPolicy>();
expectTypeOf<Layer.Error<typeof registration.handlers>>().toEqualTypeOf<never>();
type JobRpc = Extract<RpcGroup.Rpcs<typeof JobsPage.contract>, { readonly _tag: "admin.jobs.job" }>;
expectTypeOf<JobRpc["successSchema"]["EncodingServices"]>().toEqualTypeOf<never>();
expectTypeOf<JobRpc["successSchema"]["DecodingServices"]>().toEqualTypeOf<never>();
expectTypeOf<JobRpc["successSchema"]["Type"]>().toEqualTypeOf<Option.Option<JobsRow>>();
expectTypeOf<JobsRow["data"]>().toEqualTypeOf<Option.Option<unknown>>();
expectTypeOf<JobsRow["state"]>().toEqualTypeOf<JobState>();
expectTypeOf<JobsRow["output"]>().toEqualTypeOf<JobFailure | null>();
type CountsQuery = Extract<(typeof JobsPage.contract.declaration)["queries"][number], { readonly name: "counts" }>;
expectTypeOf<CountsQuery["success"]["Type"]>().toEqualTypeOf<{
	readonly activeCount: number;
	readonly failedCount: number;
	readonly queuedCount: number;
	readonly totalCount: number;
}>();

type RetryRpc = Extract<RpcGroup.Rpcs<typeof JobsPage.contract>, { readonly _tag: "admin.jobs.retry" }>;
expectTypeOf<RetryRpc["payloadSchema"]["Type"]>().toEqualTypeOf<{ readonly id: string; readonly queue: string }>();
