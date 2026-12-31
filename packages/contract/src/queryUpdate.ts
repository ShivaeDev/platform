import { Schema } from "effect";
import type { QueryReadDenied } from "#readPolicyErrors.ts";

const QueryResult = Schema.Struct({ _tag: Schema.Literal("Result"), query: Schema.String, queryIndex: Schema.Number, value: Schema.Unknown });
export type QueryResult = typeof QueryResult.Type;
export const QueryUnchanged = Schema.Struct({ _tag: Schema.Literal("Unchanged"), queryIndex: Schema.Number });
export type QueryUnchanged = typeof QueryUnchanged.Type;
export const QuerySyncing = Schema.Struct({ _tag: Schema.Literal("Syncing") });
export type QuerySyncing = typeof QuerySyncing.Type;
export const QuerySynced = Schema.Struct({ _tag: Schema.Literal("Synced"), ids: Schema.Array(Schema.Number) });
export type QuerySynced = typeof QuerySynced.Type;
export type SubscriptionEvent = { readonly _tag: "Delivered" } | QueryReadDenied;
export type QueryUpdate = QueryReadDenied | QueryResult | QueryUnchanged | QuerySyncing | QuerySynced;
