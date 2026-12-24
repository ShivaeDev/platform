import { ConfigProvider, Context, Effect, Layer, Logger, Option, Queue, Schema } from "effect";
import { HttpServer } from "effect/http";
import { RpcGroup } from "effect/rpc";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { WaitingUses } from "@shivaedev/server/WaitingUses.ts";
import type { NativeApp } from "#NativeApp.ts";
import { nativeOrigins } from "#nativeOrigins.ts";
import { nativeAssociation } from "#server/nativeAssociation.ts";
import { nativeUpdates } from "#server/nativeUpdates.ts";

type Use = NonNullable<typeof WaitingUses.Service> extends Queue.Queue<infer TUse> ? TUse : never;

const sessions = Effect.fnUntraced(function* (app: NativeApp) {
	return {
		nativeOrigins: yield* Schema.decodeUnknownEffect(NativeOrigins)(nativeOrigins(app)),
		origin: () => false,
		provider: { get: () => Effect.succeed(Option.none()) },
	} satisfies SessionPolicy["Service"];
});

export const startHost = Effect.fnUntraced(function* (app: NativeApp, updates?: string, publicUrl = "http://127.0.0.1:5173") {
	const errors: string[] = [];
	const recorded = Logger.make(({ logLevel, message }) => {
		if (logLevel === "Error") {
			errors.push(String(message));
		}
	});
	const counted = yield* Queue.unbounded<Use>();
	const services = yield* Layer.build(
		appHost({
			config: { port: 0 },
			group: RpcGroup.make(),
			handlers: Layer.empty,
			routes: Layer.merge(nativeAssociation(app), nativeUpdates(app, updates)),
			sessions: Layer.effect(SessionPolicy, Effect.orDie(sessions(app))),
		}).pipe(
			Layer.provide(Logger.layer([recorded])),
			Layer.provide(Layer.succeed(WaitingUses, counted)),
			Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ "PUBLIC_URL": publicUrl }))),
		),
	);
	return { counted, errors, url: HttpServer.formatAddress(Context.get(services, HttpServer.HttpServer).address) };
});
