import { request } from "node:http";
import { Effect } from "effect";
import type { ClientAddressOptions } from "@shivaedev/http/server/clientAddress.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { clientIpHost, STORY_PEER_HEADER } from "#test/better-auth/clientIpHost.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

interface Engine {
	client: ClientAddressOptions;
	host?: Effect.Success<ReturnType<typeof clientIpHost>>;
}

export const clientIp = storyKit({
	after: {
		*configured(engine) {
			engine.host = yield* clientIpHost(engine.client).pipe(Effect.provide(memoryStore));
		},
	},
	around: withIdentityDatabase,
	clock: storyClock,
	create: (): Engine => ({ client: { trustedProxy: "127.0.0.1" } }),
	inspect: (engine) => ({ client: engine.client, url: engine.host?.baseUrl }),
	layer: postgres,
	name: "auth client IP through the mounted identity routes",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (engine, story) => {
		const host = engine.host;
		if (host === undefined) {
			throw new Error("The client IP story host has not started");
		}
		const { baseUrl } = host;

		return {
			recordedSignInLimits: () => {
				story.tell("read the sign-in HTTP spans' rate-limit address, source and response status");
				return Effect.sync(() =>
					host.spans
						.filter((span) => span.kind === "server" && span.attributes.get("url.path") === "/api/auth/sign-in/email")
						.map((span) => ({
							address: span.attributes.get("auth.rate_limit.address"),
							source: span.attributes.get("auth.rate_limit.address_source"),
							status: span.attributes.get("http.response.status_code"),
						})),
				);
			},
			signIn: (headers: Record<string, string>, peer?: string) => {
				story.tell(`Alice signs in over HTTP with ${JSON.stringify(headers)}${peer === undefined ? "" : ` from peer ${peer}`}`);
				return emailRequest(baseUrl, "sign-in", peer === undefined ? headers : { ...headers, [STORY_PEER_HEADER]: peer });
			},
			signUp: () => {
				story.tell("Alice registers an email and password over HTTP without signing in");
				return emailRequest(baseUrl, "sign-up", {});
			},
			storedSessions: () => {
				story.tell("read the session IP addresses stored in PostgreSQL");
				return Effect.flatMap(authTestDatabase, (storage) => storage.sessionIpAddresses);
			},
		};
	},
});

export function hostProxy(client: ClientAddressOptions) {
	return clientIp.trait("configured", `the host's HostClientAddress is ${JSON.stringify(client)}`, (engine) => {
		engine.client = { ...engine.client, ...client };
	});
}

export const noProxy = clientIp.trait("configured", "the host's HostClientAddress trusts no proxy", (engine) => {
	engine.client = { clientIpHeader: engine.client.clientIpHeader };
});

function emailRequest(baseUrl: string, path: string, headers: Record<string, string>) {
	return emailResponse(baseUrl, path, headers).pipe(Effect.map((response) => response.status));
}

function emailResponse(baseUrl: string, path: string, headers: Record<string, string>) {
	return Effect.promise(
		() =>
			new Promise<{ status: number; cookies: readonly string[] }>((resolve, reject) => {
				const outgoing = request(
					`${baseUrl}/api/auth/${path}/email`,
					{
						headers: { "content-type": "application/json", origin: baseUrl, ...headers },
						localAddress: "127.0.0.1",
						method: "POST",
					},
					(response) => {
						response.resume();
						response.on("end", () => resolve({ cookies: response.headers["set-cookie"] ?? [], status: response.statusCode ?? 0 }));
					},
				);
				outgoing.on("error", reject);
				outgoing.end(JSON.stringify({ email: "alice@example.test", name: "Alice", password: "story-password-123" }));
			}),
	);
}
