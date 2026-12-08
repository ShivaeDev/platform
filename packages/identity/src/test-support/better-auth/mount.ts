import process from "node:process";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";
import * as NodeServices from "@effect/platform-node/NodeServices";
import type { BetterAuthOptions } from "better-auth";
import { Clock, Effect, Layer } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { trustedOrigins } from "#server/trustedOrigins.ts";
import { emptyMount, type MountEngine, PROVIDER_SECRETS, type ProviderView, startMountHost } from "#test/better-auth/mountHost.ts";
import { storyClock } from "#test/clock.ts";

const clients = { alice: "198.51.100.10", bob: "198.51.100.20" } as const;

const SPOOFED_HOP = "192.0.2.1";

const PEER = "127.0.0.1";

type Client = keyof typeof clients;

type Answer = "accepted" | "forbidden" | "payload too large" | "rate limited" | "unavailable" | `HTTP ${number}`;

function answerOf(status: number): Answer {
	switch (status) {
		case HttpStatus.fromLiteral("OK"):
		case HttpStatus.fromLiteral("NoContent"):
			return "accepted";
		case HttpStatus.fromLiteral("Forbidden"):
			return "forbidden";
		case HttpStatus.fromLiteral("PayloadTooLarge"):
			return "payload too large";
		case HttpStatus.fromLiteral("TooManyRequests"):
			return "rate limited";
		case HttpStatus.fromLiteral("ServiceUnavailable"):
			return "unavailable";
		default:
			return `HTTP ${status}`;
	}
}

function clientIpHeader(engine: MountEngine) {
	return engine.hostClient.clientIpHeader ?? "x-forwarded-for";
}

function visit(engine: MountEngine, host: number, headers: Record<string, string>, body?: Uint8Array<ArrayBuffer>) {
	return Effect.promise(async () => {
		const response = await fetch(`${engine.urls[host]}/api/auth/visitor`, body === undefined ? { headers } : { body, headers, method: "POST" });
		await response.text();
		return answerOf(response.status);
	});
}

function clientHeaders(engine: MountEngine, client: Client | undefined): Record<string, string> {
	return client === undefined ? {} : { "x-forwarded-for": SPOOFED_HOP, [clientIpHeader(engine)]: clients[client] };
}

function clientNamed(address: string | null) {
	if (address === PEER) {
		return "the connecting peer";
	}
	if (address === SPOOFED_HOP) {
		return "the spoofed hop";
	}
	return Object.entries(clients).find(([, ip]) => ip === address)?.[0] ?? address;
}

function errorLogs(engine: MountEngine) {
	return engine.logs.filter((log) => log.level === "Error");
}

function seen(engine: MountEngine): ProviderView {
	if (engine.providerView === undefined) {
		throw new Error("No request has reached the auth provider");
	}
	return engine.providerView;
}

const signUpThroughProxy = Effect.fnUntraced(function* (engine: MountEngine, origin: string, authority: string) {
	const proxy = yield* forwardingProxy(engine.urls[0] ?? "", { headers: { host: authority } });
	return yield* Effect.promise(async () => {
		const response = await fetch(`${proxy.url}/api/auth/sign-up/email`, {
			body: JSON.stringify({ email: "alice@example.test", name: "Alice", password: "story-password-123" }),
			headers: { "content-type": "application/json", origin },
			method: "POST",
		});
		await response.text();
		return answerOf(response.status);
	});
});

export const mount = storyKit({
	after: { configured: (engine) => startMountHost(engine).pipe(Effect.provideContext(engine.store)) },
	around: withControlledDate,
	clock: storyClock,
	*create() {
		return { ...(yield* emptyMount), store: yield* Layer.build(memoryStore) };
	},
	inspect: (engine) => ({ authDown: engine.authDown, urls: engine.urls }),
	layer: NodeServices.layer,
	name: "Better Auth mount",
	stages: ["configured"],
	verbs: (engine, story) => ({
		clientAuthSaw: () => Effect.sync(() => clientNamed(seen(engine).address)),
		errorLogs: () =>
			Effect.sync(() => errorLogs(engine).map(({ message, traceId }) => ({ message: Array.isArray(message) ? message[0] : message, traceId }))),
		forwardedHeadersAuthSaw: () => Effect.sync(() => seen(engine).forwardedHeaders),
		loggedFailure: () =>
			Effect.sync(() => {
				const [log] = errorLogs(engine);
				const detail = Array.isArray(log?.message) ? log.message[1] : undefined;
				return { cause: detail?.cause?.message, cookie: detail?.cookie, message: detail?.message };
			}),
		logsMentionProviderSecrets: () => Effect.sync(() => PROVIDER_SECRETS.filter((secret) => inspect(engine.logs, { depth: 20 }).includes(secret))),
		postsBytes: (bytes: number) => {
			story.tell(`a visitor POSTs a ${bytes}-byte body to auth`);
			return visit(engine, 0, {}, new Uint8Array(bytes));
		},
		productionVisit: () =>
			Effect.gen(function* () {
				story.tell("a visitor requests auth on a production host at https://app.example without a proxy");
				const now = yield* Clock.currentTimeMillis;
				const stdout = yield* commandOutput(
					process.execPath,
					["--conditions=@shivaedev/source", fileURLToPath(import.meta.resolve("#test/better-auth/mountProduction.ts")), String(now)],
					{ env: { "NODE_ENV": "production" } },
				);
				const { address, logs, status } = JSON.parse(stdout);
				return {
					answer: answerOf(status),
					client: clientNamed(address),
					warnings: logs
						.filter(({ level }: { readonly level: string }) => level === "warn")
						.map(({ message }: { readonly message: string }) => message),
				};
			}),
		productionWithoutPublicUrl: () =>
			Effect.gen(function* () {
				story.tell("a production host starts without PUBLIC_URL");
				const now = yield* Clock.currentTimeMillis;
				const { exitCode, stderr } = yield* runCommand(
					process.execPath,
					[
						"--conditions=@shivaedev/source",
						fileURLToPath(import.meta.resolve("#test/better-auth/mountProduction.ts")),
						String(now),
						"without PUBLIC_URL",
					],
					{ env: { "NODE_ENV": "production" } },
				);
				return {
					exitCode,
					refusal: stderr.includes("ConfigError") && stderr.includes('"PUBLIC_URL"') ? "configuration error naming PUBLIC_URL" : stderr,
				};
			}),
		providerFails: () =>
			Effect.sync(() => {
				story.tell("the authentication provider throws an error carrying a token, a password and a cookie");
				engine.authDown = true;
			}),
		providerReached: () => Effect.sync(() => (engine.providerView === undefined ? "not reached" : "reached")),
		request: (client?: Client) => {
			story.tell(
				client === undefined
					? "a visitor requests auth"
					: `${client} at ${clients[client]} requests auth through the proxy at ${PEER}, which names her in ${clientIpHeader(engine)}${clientIpHeader(engine) === "x-forwarded-for" ? "" : ` and forwards a spoofed x-forwarded-for of ${SPOOFED_HOP}`}`,
			);
			return visit(engine, 0, clientHeaders(engine, client));
		},
		requestInTrace: (traceId: string) => {
			story.tell(`a visitor requests auth inside trace ${traceId}`);
			return visit(engine, 0, { traceparent: `00-${traceId}-1234567890abcdef-01` });
		},
		requestSecondHost: () => {
			story.tell("a visitor requests auth from the second host");
			return visit(engine, 1, {});
		},
		signUp: (origin: string, authority = new URL(origin).host) => {
			story.tell(`alice signs up from ${origin} through a development proxy that sends Host ${authority}`);
			return signUpThroughProxy(engine, origin, authority);
		},
		startDeclaring: (origins: readonly string[]) => {
			story.tell(`an auth host starts with an auth declaration naming the native origins ${origins.join(", ")}`);
			return startMountHost({ ...engine, nativeOrigins: origins }).pipe(
				Effect.provide(memoryStore),
				Effect.as("started"),
				Effect.catchTag("ConfigError", () => Effect.succeed("failed with config error")),
			);
		},
		startSecondHost: () => {
			story.tell("a second auth host starts in the same process");
			return startMountHost(engine).pipe(Effect.provide(memoryStore));
		},
		startSecondMount: () => {
			story.tell("a second auth mount starts with the same host store");
			return startMountHost(engine).pipe(Effect.provideContext(engine.store));
		},
		startWithoutSecret: () => {
			story.tell("an auth host starts without BETTER_AUTH_SECRET");
			const { BETTER_AUTH_SECRET: _secret, ...env } = engine.env;
			return startMountHost({ ...engine, env }).pipe(
				Effect.provide(memoryStore),
				Effect.as("started"),
				Effect.catchTag("ConfigError", (error) =>
					Effect.succeed(String(error).includes("BETTER_AUTH_SECRET") ? "failed naming BETTER_AUTH_SECRET" : String(error)),
				),
			);
		},
	}),
});

export function hostBodyLimit(bytes: number) {
	return mount.trait("configured", `the auth routes' HttpServer limits request bodies to ${bytes} bytes`, (engine) => {
		engine.hostBodyLimit = bytes;
	});
}

export const noHostBodyLimit = mount.trait("configured", "the auth routes' HttpServer sets no request body limit", (engine) => {
	engine.hostBodyLimit = undefined;
});

export function hostClientAddress(header: string, trustedProxy?: string) {
	return mount.trait(
		"configured",
		`the auth routes' HttpServer provides HostClientAddress naming clients in ${header}${trustedProxy === undefined ? " with no trusted proxy" : ` and trusting ${trustedProxy}`}`,
		(engine) => {
			engine.hostClient = { clientIpHeader: header, trustedProxy };
		},
	);
}

export function authOptions(line: string, options: Pick<BetterAuthOptions, "baseURL">) {
	return mount.trait("configured", line, (engine) => {
		Object.assign(engine.authOptions, options);
	});
}

export function nativeOrigins(origins: readonly string[]) {
	return mount.trait("configured", `the auth declaration names the native origins ${origins.join(", ")}`, (engine) => {
		engine.nativeOrigins = origins;
	});
}

export function browserOrigins(allow: readonly string[]) {
	return mount.trait("configured", `identity's browser origin policy, given to the mount, allows ${allow.join(", ")}`, (engine) => {
		engine.origin = trustedOrigins({ allow, missing: "allow" });
	});
}

export function environment(env: Record<string, string>) {
	return mount.trait("configured", `auth configuration is ${JSON.stringify(env)}`, (engine) => {
		Object.assign(engine.env, env);
	});
}

export function applicationRateLimit(enabled: boolean) {
	return mount.trait("configured", `the application's Better Auth options ${enabled ? "enable" : "disable"} rate limiting`, (engine) => {
		engine.rateLimit.enabled = enabled;
	});
}

export const memoryStorage = mount.trait("configured", "the app explicitly selects memory rate-limit storage", (engine) => {
	engine.rateLimit.storage = "memory";
});
