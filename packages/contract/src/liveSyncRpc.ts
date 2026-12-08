import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { CommandInvalidation } from "#serverMetadata.ts";

export const LIVE_SYNC_CONTRACT = "platform.liveSync";
export const LIVE_SYNC_COMMAND = "request";
const LIVE_SYNC_TAG = `${LIVE_SYNC_CONTRACT}.${LIVE_SYNC_COMMAND}` as const;
export const LIVE_SYNC: string = LIVE_SYNC_TAG;
// Typed as an operation types its rejection union, so the copy matches the host's declaration.
const rejected: Schema.Union<readonly (typeof InternalServerError | typeof ServiceUnavailable)[]> = Schema.Union([
	InternalServerError,
	ServiceUnavailable,
]);

// The browser's copy of the sync command: the host's declaration in LiveSync.ts is an operation file, which a browser bundle refuses.
export const liveSyncRpc = RpcGroup.make(
	Rpc.make(LIVE_SYNC_TAG, { error: rejected, success: Schema.Void }).annotate(CommandInvalidation, { invalidates: () => [] }),
);

export type LiveSyncRpc = RpcGroup.Rpcs<typeof liveSyncRpc>;
