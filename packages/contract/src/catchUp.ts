import { Effect, Queue } from "effect";
import type { Rpc, RpcClient } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { backoff } from "@shivaedev/errors/backoff.ts";
import type { ActivityTracker } from "#clientActivities.ts";
import { liveSyncRequest } from "#liveSyncRequest.ts";
import type { LiveSyncRpc } from "#liveSyncRpc.ts";
import type { Reflection } from "#reflection.ts";

// A stream that may have opened behind a command's token passes a later one, sent on its own once the stream confirms tokens.
export function catchUp(
	reflection: Reflection,
	client: RpcClient.RpcClient.Flat<Rpc.Any | LiveSyncRpc, RpcClientError>,
	connected: Effect.Effect<void, RpcClientError>,
	activity: Pick<ActivityTracker, "catchUp">,
) {
	return Queue.take(reflection.catchUps).pipe(
		Effect.andThen(connected),
		Effect.andThen(activity.catchUp(Effect.suspend(() => liveSyncRequest(client, { client: reflection.client, id: reflection.token() })))),
		// The commands that wait for it end only once a host has taken it, so it is asked again after a lost connection.
		Effect.retry(backoff("1 second", "30 seconds")),
		Effect.forever,
		Effect.forkScoped,
	);
}
