import { testUtils } from "better-auth/plugins";
import { ConfigProvider, Deferred, type Duration, Effect, Exit, Layer, Scope } from "effect";
import { postgresStore } from "@shivaedev/rate-limit/adapters/postgresStore.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import type { AuthEmail, BetterAuthEmails } from "#server/better-auth/emails.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { recorder } from "#test/rpc/harness.ts";

export const emailHost = Effect.fnUntraced(function* (window?: Duration.Input, messages: AuthEmail[] = [], windows?: BetterAuthEmails["windows"]) {
	const scope = yield* Scope.make();
	const stop = Scope.close(scope, Exit.void);
	yield* Effect.addFinalizer(() => stop);
	const database = yield* PostgresTestDatabase;
	const context = yield* Layer.build(postgresLayer(database.url, clientOptions({ maxConnections: 2 }))).pipe(Scope.provide(scope));
	return yield* makeEmailHost(window, messages, windows).pipe(
		Effect.provideContext(context),
		Scope.provide(scope),
		Effect.map((host) => ({ ...host, stop })),
	);
});

const makeEmailHost = Effect.fnUntraced(function* (window: Duration.Input | undefined, messages: AuthEmail[], windows: BetterAuthEmails["windows"]) {
	const recorded = recorder();
	const delivery = { available: true, held: false };
	const started = yield* Deferred.make<void>();
	const release = yield* Deferred.make<void>();
	const deliver = Effect.fnUntraced(function* (message: AuthEmail) {
		if (delivery.held) {
			yield* Deferred.succeed(started, undefined);
			yield* Deferred.await(release);
		}
		if (!delivery.available) {
			return yield* Effect.fail({ code: "MAIL_UNAVAILABLE", message: "Mail is unavailable" });
		}
		yield* Effect.log(message);
		yield* Effect.annotateCurrentSpan("auth.email", message);
		messages.push(message);
	}, Effect.withSpan("AuthEmail.deliver"));
	const options = {
		"baseURL": "https://auth.example.test",
		database: yield* betterAuthDatabase(),
		emailAndPassword: { enabled: true, requireEmailVerification: true },
		logger: { disabled: true },
		plugins: [testUtils()],
		user: { changeEmail: { enabled: true } },
	};
	yield* migrateBetterAuth({ options });
	const mounted = yield* betterAuthMount(
		{ options },
		{
			emails: {
				deliver,
				routes: {
					AccountAlreadyExists: "https://app.example.test/sign-in?from=email",
					ApproveEmailChange: "https://app.example.test/approve-email-change",
					ConfirmAccount: "https://app.example.test/confirm-account",
					ConfirmNewAddress: "https://app.example.test/confirm-new-address",
					ResetPassword: "https://app.example.test/reset-password?from=email",
				},
				...(window === undefined ? {} : { window }),
				...(windows === undefined ? {} : { windows }),
			},
			hardening: { requirePasswordForEmailChange: false },
		},
	)
		.pipe(Effect.provide(recorded.layer), Effect.provide(postgresStore))
		.pipe(
			Effect.provide(
				ConfigProvider.layer(
					ConfigProvider.fromEnv({
						env: { "AUTH_RATE_LIMIT_ENABLED": "false", "BETTER_AUTH_SECRET": "email-stories-secret-with-at-least-32-characters" },
					}),
				),
			),
		);
	return { auth: mounted.auth, delivery, messages, recorded, release, started };
});
