import { Effect, Schema } from "effect";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { start, teardown } from "#test/app-host/lifecycle.ts";
import { emptyHost, type HostState } from "#test/app-host/state.ts";
import { hostVerbs } from "#test/app-host/verbs.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

export function hostOptions() {
	return {
		after: {
			configured: (state: HostState) =>
				Effect.gen(function* () {
					yield* Effect.addFinalizer(() => teardown(state).pipe(Effect.orDie));
					yield* start(state);
				}),
		},
		clock: "test" as const,
		*create() {
			const state = yield* emptyHost;
			yield* Effect.addFinalizer(() =>
				Effect.gen(function* () {
					for (const cleanup of state.cleanup.toReversed()) {
						yield* Effect.promise(async () => {
							await cleanup();
						});
					}
				}),
			);
			return state;
		},
		inspect: (state: HostState) => ({
			address: state.address,
			bootFailure: state.bootFailure,
			calls: state.calls,
			lifecycle: state.lifecycle,
			logs: state.logs.logs,
			lookups: state.lookups,
		}),
		name: "app host",
		stages: ["configured", "listening"] as const,
		verbs: hostVerbs,
	};
}

export const host = storyKit(hostOptions());
export const postgresHost = storyKit({
	...hostOptions(),
	around: withIsolatedDatabase,
	*create() {
		const state = yield* hostOptions().create();
		state.database = yield* PostgresTestDatabase;
		return state;
	},
	layer: postgres,
	runIf: testDatabase,
});

export function environment(env: Record<string, string>) {
	return host.trait("configured", `the host environment is ${JSON.stringify(env)}`, (state) => {
		Object.assign(state.env, env);
	});
}
export function configuration(config: { port?: number; host?: string; maxBodySize?: number; sensitiveKeys?: readonly string[] }) {
	return host.trait("configured", `the host configuration is ${JSON.stringify(config)}`, (state) => {
		Object.assign(state.config, config);
	});
}
export const startupFails = host.trait("configured", "startup must fail", (state) => {
	state.expectBootFailure = true;
});
export const sessionPolicy = host.trait("configured", "the fixture resolves sessions", (state) => {
	state.loopback = false;
});

export function declaredNativeOrigins(origins: readonly string[]) {
	return host.trait("configured", `the auth policy declares the native origins ${origins.join(" and ")}`, (state) => {
		state.loopback = false;
		state.nativeOrigins = Schema.decodeUnknownSync(NativeOrigins)(origins);
	});
}
