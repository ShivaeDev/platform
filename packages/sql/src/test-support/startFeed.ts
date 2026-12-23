import { Effect, Layer } from "effect";
import type { SyncToken } from "@shivaedev/changes/syncToken.ts";
import { postgresChanges } from "#postgresChanges.ts";
import type { ChangeFeedEngine } from "#test/changeFeedEngine.ts";
import { recordingClient } from "#test/recordingClient.ts";

export function startFeed(engine: ChangeFeedEngine, channel: string) {
	const { client, heard, payloads } = engine;
	const feed = postgresChanges({
		channel,
		client: recordingClient(client, payloads),
		resync: Effect.sync(() => heard.push("everything")),
		synced: (token: SyncToken) => Effect.sync(() => heard.push(`sync token ${token.id} of ${token.client}`)),
	});
	return Effect.tap(Layer.build(feed), (binding) =>
		Effect.sync(() => {
			engine.binding.current = binding;
		}),
	);
}
