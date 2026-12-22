import { Context, Effect, Option, Schema } from "effect";
import { RpcMiddleware } from "effect/rpc";
import { collection } from "@shivaedev/changes/keys.ts";
import { command, query } from "#operation.ts";
import { MissingReadPolicy, QueryReadDenied } from "#readPolicyErrors.ts";

export const records = collection("timeline", Schema.Number, { listId: Schema.Number });
export const lists = collection("timeline-lists", Schema.Number, { scope: Schema.String });
export class Unavailable extends Schema.TaggedError<Unavailable>()("Unavailable", {}) {}
export class TimelineData extends Context.Service<
	TimelineData,
	{
		readonly load: (scope: string) => Effect.Effect<readonly string[], Unavailable>;
	}
>()("@shivaedev/contract/test/TimelineData") {}
export class Guard extends RpcMiddleware.Service<Guard>()("@shivaedev/contract/test/TimelineGuard", {
	error: Schema.Union([MissingReadPolicy, QueryReadDenied]),
}) {}
export const Timeline = query("timeline", {
	payload: { scope: Schema.String },
	readPolicy: ({ scope }, viewer) => Effect.succeed(Option.exists(viewer, ({ id }) => id === scope)),
	reads: ({ scope }) => [lists.bucket.scope(scope)],
	rejections: { Unavailable },
	success: Schema.Array(Schema.String),
});
export const Edit = command("edit", {
	invalidates: (_payload, listId) => [records.bucket.listId(listId)],
	payload: { body: Schema.String, id: Schema.Number },
	rejections: { Unavailable },
	success: Schema.Number,
});
export const Create = command("create", {
	invalidates: ({ scope }) => [lists.bucket.scope(scope)],
	payload: { body: Schema.String, id: Schema.Number, scope: Schema.String },
	rejections: { Unavailable },
});
