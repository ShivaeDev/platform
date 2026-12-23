import { Effect, Queue } from "effect";
import type { Rpc, RpcClient } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { backoff } from "@shivaedev/errors/backoff.ts";
import type { ActivityTracker } from "#clientActivities.ts";
import { LIVE_SYNC, type LiveSyncRpc } from "#liveSyncRpc.ts";
import type { Reflection } from "#reflection.ts";
import { commandSyncHeaders } from "#syncHeader.ts";

// A stream that may have opened behind a command's token passes a later one, sent on its own once the stream confirms tokens.
export function catchUp(
	reflection: Reflection,
	client: RpcClient.RpcClient.Flat<Rpc.Any | LiveSyncRpc, RpcClientError>,
	connected: Effect.Effect<void, RpcClientError>,
	activity: Pick<ActivityTracker, "catchUp">,
) {
	const request = Effect.suspend(() =>
		client(LIVE_SYNC, undefined, { headers: commandSyncHeaders({ client: reflection.client, id: reflection.token() }) }),
	);
	const asked = connected.pipe(
		Effect.andThen(activity.catchUp(request)),
		// The commands that wait for it end only once a host has taken it, so a failed request is asked again even when no stream reopens.
		Effect.retry(backoff("1 second", "30 seconds")),
		Effect.catchDefect((defect) => Effect.logError("The host could not take a catch-up, so commands that wait for it stay unconfirmed", defect)),
	);
	return Queue.take(reflection.catchUps).pipe(Effect.andThen(asked), Effect.forever, Effect.forkScoped);
}
