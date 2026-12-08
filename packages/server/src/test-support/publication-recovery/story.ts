import { layerWebSocket } from "@effect/platform-node/NodeSocket";
import { Effect, Layer, Schema } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appHost } from "#appDatabase.ts";
import { completePublication } from "#test/completePublication.ts";
import { postgres, testDatabase } from "#test/postgres.ts";
import { Api, handlers, migrations } from "#test/publication-recovery/feature.ts";
import { followHints } from "#test/rpc/followHints.ts";

const openHost = Effect.gen(function* () {
	const database = yield* PostgresTestDatabase;
	const recorder = yield* logRecorder;
	const services = yield* Layer.build(
		appHost({ config: { databaseUrl: database.url, port: 0 }, group: Api, handlers, migrations, policy: "loopback", postgresSettings: {} }).pipe(
			Layer.provide(recorder.layer),
		),
	);
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(services));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("Expected a TCP host");
	}
	const protocol = yield* Layer.build(
		RpcClient.layerProtocolSocket().pipe(Layer.provide([layerWebSocket(`ws://127.0.0.1:${address.port}/rpc`), RpcSerialization.layerNdjson])),
	);
	const client = yield* RpcClient.make(Api, { flatten: true }).pipe(Effect.provideContext(protocol));
	const feed = yield* followHints(client("recovery.$changes", { queries: [{ payload: undefined, query: "list" }] }));
	function errors() {
		return recorder.logs.filter((log) => log.level === "Error").map((log) => String(log.message));
	}
	return { client, errors, feed };
});

export const publicationRecoveryStory = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		return { local: yield* openHost, remote: yield* openHost };
	},
	layer: postgres,
	name: "publication recovery through two hosts",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => ({
		errors: engine.local.errors,
		initialHints: () => ({ local: engine.local.feed.hints, remote: engine.remote.feed.hints }),
		nextHint: (location: "local" | "remote") => engine[location].feed.next,
		saveWithOversizedKey: (title: string) => {
			story.tell(`save ${title} with a declared key exceeding PostgreSQL's notification limit`);
			return completePublication(engine.local.client("recovery.save", { key: "x".repeat(8000), title }), 2, story.tell);
		},
		shown: (location: "local" | "remote") =>
			Effect.sync(() => Schema.decodeUnknownSync(Schema.Array(Schema.String))(engine[location].feed.values.get(0))),
	}),
});
