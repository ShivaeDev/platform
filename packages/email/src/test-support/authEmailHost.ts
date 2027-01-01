import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { testUtils } from "better-auth/plugins";
import { ByteSize, ConfigProvider, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import { TestClock } from "effect/testing";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import type { AuthEmailQueueOptions } from "#server/authEmailQueue.ts";
import { authEmailQueue } from "#server/authEmailQueue.ts";

export const APP_ORIGIN = "https://app.example.test";

const settings = { "BETTER_AUTH_SECRET": "auth-email-queue-stories-secret-with-32-characters", "PUBLIC_URL": APP_ORIGIN };

// webHost's default body limit, which the auth routes need from a server built outside it.
const hostRequestLimit = HttpRouter.middleware(
	(effect) => Effect.provideService(effect, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(1024 * 1024)),
	{ global: true },
);

export interface AuthEmailHostOptions extends Pick<AuthEmailQueueOptions, "copy" | "windows"> {
	readonly codes?: boolean;
}

export const authEmailHost = Effect.fnUntraced(function* ({ codes, ...options }: AuthEmailHostOptions) {
	const server = yield* Layer.build(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(server));
	const baseUrl = HttpServer.formatAddress(address);
	const Auth = defineAuth({
		codes: codes === true ? true : undefined,
		options: {
			"baseURL": baseUrl,
			emailAndPassword: { enabled: codes !== true, requireEmailVerification: true },
			logger: { disabled: true },
			plugins: [testUtils()],
			user: { changeEmail: { enabled: true } },
		},
	});
	const database = yield* PostgresTestDatabase;
	const sql = yield* Layer.build(postgresLayer(database.url, clientOptions({ maxConnections: 2 })));
	yield* rateLimitWindows.apply.pipe(Effect.provideContext(sql));
	yield* migrateBetterAuth(Auth).pipe(Effect.provideContext(sql));
	const AuthEmails = authEmailQueue(options);
	const mail = yield* inbox();
	const jobs = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
	const config = ConfigProvider.layer(ConfigProvider.fromEnv({ env: settings }));
	const worker = yield* Layer.build(
		workerLayer(AuthEmails.registration.jobs).pipe(
			Layer.provideMerge(queueLayer(AuthEmails.registration.jobs)),
			Layer.provide(mail.mailerLayer),
			Layer.provide(pgBossLayer({ connectionString: database.url })),
			Layer.provide(Layer.succeed(JobsClientFactory, jobs.clientFactory)),
			Layer.provide(config),
		),
	);
	const emails = yield* AuthEmails.emails.pipe(Effect.provideContext(worker), Effect.provide(config));
	const { auth, routes, sessions } = yield* betterAuthMount(Auth, { emails }).pipe(Effect.provideContext(sql), Effect.provide(config));
	yield* Layer.build(HttpRouter.serve(Layer.merge(routes, hostRequestLimit), { disableLogger: true })).pipe(
		Effect.provideContext(server),
		Effect.provideService(SessionPolicy, sessions),
	);
	return { auth, baseUrl, jobs, mail };
});
