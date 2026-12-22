import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Effect, Layer } from "effect";
import { Migrator } from "effect/sql";
import { appDatabase } from "#appDatabase.ts";

NodeRuntime.runMain(
	Layer.build(appDatabase({ migrations: { loader: Migrator.fromRecord({}) }, postgresSettings: {} })).pipe(
		Effect.scoped,
		Effect.provide(NodeCrypto.layer),
	),
);
