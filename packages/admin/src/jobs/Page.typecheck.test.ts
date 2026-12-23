import { Context, Effect, type Layer, Schema, SchemaGetter } from "effect";
import type { RpcGroup } from "effect/rpc";
import { expectTypeOf } from "vitest";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { PgBoss } from "@shivaedev/jobs/server/PgBoss.ts";
import { Jobs } from "#Jobs.ts";
import type { JobsEntry } from "#jobs/entry.ts";
import type { JobsPage } from "#jobs/Page.ts";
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
