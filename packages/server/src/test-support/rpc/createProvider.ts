import { getMigrations } from "better-auth/db/migration";
import { testUtils } from "better-auth/plugins";
import { ConfigProvider, Effect } from "effect";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";

export const ORIGIN = "http://localhost:3000";

export const createProvider = Effect.fnUntraced(function* () {
	const database = yield* betterAuthDatabase();
	const options = {
		"baseURL": ORIGIN,
		database,
		plugins: [testUtils()],
		session: { cookieCache: { enabled: false } },
	};
	yield* Effect.promise(async () => (await getMigrations(options)).runMigrations());
	const { auth, sessions } = yield* betterAuthMount({ options }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
	);
	return { auth, sessions };
});

export type Provider = Effect.Success<ReturnType<typeof createProvider>>;
