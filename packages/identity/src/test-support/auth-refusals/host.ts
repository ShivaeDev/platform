import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { betterAuth } from "better-auth";
import { createAuthClient } from "better-auth/client";
import { testUtils } from "better-auth/plugins";
import { ConfigProvider, Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { postgresMigration } from "@shivaedev/rate-limit/postgresMigration.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { CURRENT_PASSWORD, PASSWORD_HASH } from "#test/passwords.ts";

export const ApplicationCode = Schema.Literals(["MEMBERS_ONLY", "MAIL_UNAVAILABLE"]);
const Access = roleSet(role("member", []));

export interface Refusals {
	delivery: boolean;
	hook: boolean;
	policy: "refused" | "unavailable" | undefined;
	seed: boolean;
}

export const refusalHost = Effect.fnUntraced(function* (refusals: Refusals, signInPolicy: boolean) {
	yield* postgresMigration;
	const options = {
		database: yield* betterAuthDatabase(),
		emailAndPassword: { enabled: true },
		emailVerification: { sendOnSignUp: true },
		logger: { disabled: true },
		plugins: [testUtils()],
		secret: "auth-refusal-stories-secret-at-least-32-characters",
	};
	yield* migrateBetterAuth({ defaultRole: "member", options });
	const { secret, ...hosted } = options;
	const host = {
		databaseHooks: {
			session: {
				create: {
					before: () => (refusals.hook ? Effect.fail({ code: "MEMBERS_ONLY", message: "Membership is required" }) : Effect.void),
				},
			},
		},
		emails: {
			deliver: () => (refusals.delivery ? Effect.fail({ code: "MAIL_UNAVAILABLE", message: "Mail is unavailable" }) : Effect.void),
			routes: {
				AccountAlreadyExists: "https://app.example.test/sign-in",
				ApproveEmailChange: "https://app.example.test/approve-email-change",
				ConfirmAccount: "https://app.example.test/confirm-account",
				ConfirmNewAddress: "https://app.example.test/confirm-new-address",
				ResetPassword: "https://app.example.test/reset-password",
			},
		},
		roleSeed: Effect.succeed({ onSignIn: () => (refusals.seed ? Effect.fail("Role storage is unavailable") : Effect.void) }),
		...(signInPolicy
			? {
					signIn: {
						rule: () =>
							refusals.policy === "unavailable" ? Effect.fail("Membership service is unavailable") : Effect.succeed(refusals.policy !== "refused"),
					},
				}
			: {}),
	};
	const mounted = yield* betterAuthMount({ defaultRole: "member", options: hosted, roles: Access }, host)
		.pipe(Effect.provide(memoryStore))
		.pipe(
			Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "AUTH_RATE_LIMIT_ENABLED": "false", "BETTER_AUTH_SECRET": secret } }))),
		);
	const context = yield* Layer.build(
		HttpRouter.serve(Layer.merge(mounted.routes, hostRequestLimit), { disableLogger: true }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
		),
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Auth refusal stories require a TCP listener");
	}
	const fixtures = betterAuth(options);
	yield* Effect.promise(async () => {
		const { test, internalAdapter } = await fixtures.$context;
		const user = await test.saveUser(test.createUser({ email: "alice@example.test", name: "alice" }));
		await internalAdapter.createAccount({ accountId: user.id, password: PASSWORD_HASH, providerId: "credential", userId: user.id });
	});
	const storage = yield* authTestDatabase;
	return {
		client: createAuthClient({ "baseURL": `http://127.0.0.1:${server.address.port}` }),
		credentials: { email: "alice@example.test", password: CURRENT_PASSWORD },
		storedSessions: Effect.map(storage.sessions, (rows) => rows.map(({ email }) => email)),
		storedUsers: Effect.map(storage.users, (rows) => rows.map(({ email }) => email)),
	};
});
