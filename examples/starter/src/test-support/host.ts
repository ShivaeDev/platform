import { ConfigProvider, Effect, Layer, Logger, Redacted, References } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { makePgBossTesting, type PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { applicationHost } from "#server/applicationHost.ts";
import { testPoolSizes } from "#test-support/poolSizes.ts";

export const secret = Redacted.make(AUTH_TEST_SECRET);
export const PUBLIC_URL = "https://app.example";

export interface HostOptions {
	readonly deployed?: boolean;
	readonly jobsTesting?: PgBossTesting;
	readonly otlpEndpoint?: string;
	readonly ownerAccounts?: string;
	readonly publicUrl?: "unset";
	readonly replacements?: Layer.Layer<never>;
	readonly trustedProxy?: string | undefined;
}

function hostEnv(options: HostOptions, deployed: boolean) {
	const entries = {
		"AUTH_OWNER_ACCOUNTS": options.ownerAccounts,
		"BETTER_AUTH_SECRET": AUTH_TEST_SECRET,
		"HOST": deployed ? "0.0.0.0" : undefined,
		"OTEL_EXPORTER_OTLP_ENDPOINT": options.otlpEndpoint,
		"PORT": deployed ? "0" : undefined,
		"PUBLIC_URL": deployed && options.publicUrl !== "unset" ? PUBLIC_URL : undefined,
		"TRUSTED_PROXY": options.trustedProxy,
	};
	return Object.fromEntries(Object.entries(entries).filter((entry): entry is [string, string] => entry[1] !== undefined));
}

export const startHost = Effect.fn("AppStory.startHost")(function* (options: HostOptions = {}) {
	const deployed = options.deployed === true;
	const jobsTesting = options.jobsTesting ?? makePgBossTesting();
	const database = yield* PostgresTestDatabase;
	const env = hostEnv(options, deployed);
	const host = applicationHost({
		databaseUrl: database.url,
		poolSizes: testPoolSizes,
		replacements: Layer.merge(Layer.succeed(JobsClientFactory, jobsTesting.clientFactory), options.replacements ?? Layer.empty),
		...(deployed ? {} : { port: 0 }),
	}).pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "NODE_ENV": "test", ...env } }))));
	const logs: { level: string; message: unknown; annotations: Record<string, unknown> }[] = [];
	const logger = Logger.make((entry) => {
		logs.push({
			annotations: entry.fiber.getRef(References.CurrentLogAnnotations),
			level: entry.logLevel,
			message: entry.message,
		});
	});
	const context = yield* Layer.build(host.pipe(Layer.provideMerge(Logger.layer([logger]))));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP server");
	}
	const upstream = `http://127.0.0.1:${server.address.port}`;
	const proxy = deployed
		? yield* forwardingProxy(upstream, {
				headers: {
					host: options.publicUrl === "unset" ? new URL(upstream).host : "internal.test",
					"x-forwarded-host": "app.example",
					"x-forwarded-proto": "https",
				},
			})
		: undefined;
	const baseUrl = proxy?.url ?? upstream;
	return { baseUrl, context, jobsTesting, logs, origin: deployed ? PUBLIC_URL : baseUrl, secureCookies: deployed && options.publicUrl !== "unset" };
});

export type RunningHost = Effect.Success<ReturnType<typeof startHost>>;
