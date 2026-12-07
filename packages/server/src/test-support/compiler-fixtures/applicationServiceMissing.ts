import { Context, Effect, Layer, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import type { AppModule } from "#AppModule.ts";
import { appHost } from "#appDatabase.ts";
import { applicationServices } from "#applicationServices.ts";
import { appModules } from "#appModules.ts";

class Grants extends Context.Service<Grants, { readonly granted: Effect.Effect<boolean> }>()("@shivaedev/server/compiler/Grants") {}

const Connected = defineModule({
	name: "connectedApps",
	operations: [
		query("connected", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			*run() {
				return yield* (yield* Grants).granted;
			},
		}),
	],
	wire: { connected: { rejections: {}, success: Schema.Boolean } },
});

const connectedApps = { applicationServices: applicationServices<Grants>(), module: Connected } satisfies AppModule;

const host = Layer.unwrap(
	Effect.map(appModules([connectedApps]), (modules) =>
		appHost({
			application: Effect.gen(function* () {
				return yield* Effect.succeed({ group: modules.group, handlers: modules.handlers, policy: "loopback" as const, services: modules.services });
			}),
			migrations: modules.migrations,
			postgresSettings: {},
		}),
	),
);

Layer.launch(host) satisfies Effect.Effect<never, Layer.Error<typeof host>, never>;
