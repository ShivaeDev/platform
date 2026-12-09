import type { BetterAuthOptions } from "better-auth";
import { ConfigProvider, Effect } from "effect";
import type { AuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";

// The DOM screens post from the test environment's page origin, so the mounted auth admits it.
const DOM_PAGE_ORIGIN = "http://localhost:3000";

export const storyAuth = Effect.fnUntraced(function* <const TOptions extends BetterAuthOptions>(auth: AuthDeclaration<TOptions>) {
	yield* migrateBetterAuth(auth);
	const mounted = yield* betterAuthMount(auth, { origin: { allow: [DOM_PAGE_ORIGIN], missing: "allow" } }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "admin-story-secret-at-least-32-characters" } }))),
	);
	return { ...mounted, context: yield* Effect.promise(() => mounted.auth.$context) };
});
