import { Effect, Schema } from "effect";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { post } from "#test/app-host/fixture.ts";
import { Ping } from "#test/app-host/ping.ts";
import { clientIpHost } from "#test/better-auth/clientIpHost.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

interface Engine {
	env: Record<string, string>;
	host?: Effect.Success<ReturnType<typeof clientIpHost>>;
	proxyPeer?: string;
	visitor?: Effect.Success<ReturnType<typeof httpVisitor>>;
}

const SessionUser = Schema.NullOr(Schema.Struct({ user: Schema.Struct({ email: Schema.String }) }));
const ALICE = { email: "alice@example.test", name: "Alice", password: "story-password-123" };

export const clientIp = storyKit({
	after: {
		*configured(engine) {
			engine.host = yield* clientIpHost(engine.env, engine.proxyPeer);
			// A visitor opened on the public URL, or on the local host without one, sends no headers of its own.
			engine.visitor = yield* httpVisitor(engine.host.baseUrl, engine.env.PUBLIC_URL === undefined ? {} : { baseUrl: engine.env.PUBLIC_URL });
		},
	},
	around: withIsolatedDatabase,
	clock: "test",
	create: (): Engine => ({ env: { "TRUSTED_PROXY": "127.0.0.1" } }),
	inspect: (engine) => ({ env: engine.env, url: engine.host?.baseUrl }),
	layer: postgres,
	name: "auth client IP through appHost",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (engine, story) => {
		const host = engine.host;
		if (host === undefined) {
			throw new Error("The client IP story host has not started");
		}
		const { baseUrl } = host;
		const visitor = engine.visitor;
		if (visitor === undefined) {
			throw new Error("The client IP story visitor has not opened");
		}
		const visitorPosts = Effect.fnUntraced(function* (path: string, body: object) {
			const response = yield* visitor.request(`/api/auth/${path}`, {
				body: JSON.stringify(body),
				headers: { "content-type": "application/json" },
				method: "POST",
			});
			yield* Effect.promise(() => response.text());
			return response.status;
		});

		return {
			rpcStatus: (origin: string) => {
				story.tell(`RPC arrives with Origin ${origin} through Railway's HTTPS proxy`);
				return Effect.promise(() =>
					post(baseUrl, {
						host: "internal.test",
						origin,
						"x-forwarded-host": "app.example",
						"x-forwarded-proto": "https",
					}),
				);
			},
			sessionIpAddress: (cookies: readonly string[]) => {
				story.tell("read Alice's session IP address over HTTP");
				return Effect.promise(async () => {
					const response = await fetch(`${baseUrl}/api/auth/get-session`, {
						headers: { cookie: cookies.map((cookie) => cookie.split(";")[0]).join("; ") },
					});
					const body = Schema.decodeUnknownSync(Schema.Struct({ session: Schema.Struct({ ipAddress: Schema.String }) }))(await response.json());
					return body.session.ipAddress;
				});
			},
			sessionOfVisitor: Effect.fnUntraced(function* () {
				story.tell("Alice's visitor asks Better Auth whose session it carries");
				const response = yield* visitor.request("/api/auth/get-session");
				const session = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(SessionUser))(yield* Effect.promise(() => response.text()));
				return session === null ? "no session" : `signed in as ${session.user.email}`;
			}, Effect.orDie),
			signInResponse: (headers: Record<string, string>) => {
				story.tell("Alice signs in through Railway's proxy");
				return emailResponse(baseUrl, "sign-in", headers);
			},
			signUp: () => {
				story.tell("Alice registers an email and password over HTTP without signing in");
				return emailRequest(baseUrl, "sign-up", engine.env.PUBLIC_URL === undefined ? {} : { origin: engine.env.PUBLIC_URL });
			},
			visitorPings: Effect.fnUntraced(function* () {
				story.tell("Alice's visitor pings over WebSocket RPC");
				return yield* (yield* visitor.rpc(Ping)).ping();
			}),
			visitorSignsIn: () => {
				story.tell("Alice signs in through her visitor");
				return visitorPosts("sign-in/email", { email: ALICE.email, password: ALICE.password });
			},
			visitorSignsUp: () => {
				story.tell("Alice registers an email and password through her visitor");
				return visitorPosts("sign-up/email", ALICE);
			},
		};
	},
});

export const railway = clientIp.trait("configured", "Railway proxy settings with a simulated transport peer", (engine) => {
	Object.assign(engine.env, {
		"AUTH_CLIENT_IP_HEADER": "x-real-ip",
		"HOST": "0.0.0.0",
		"PUBLIC_URL": "https://app.example",
		"TRUSTED_PROXY": "100.64.0.0/10",
	});
	engine.proxyPeer = "100.64.0.2";
});

export const servedLocally = clientIp.trait("configured", "the host runs locally, with no public URL and no trusted proxy", (engine) => {
	engine.env = Object.fromEntries(Object.entries(engine.env).filter(([key]) => key !== "TRUSTED_PROXY"));
});

export const deployedBehindProxy = clientIp.trait(
	"configured",
	"the host serves https://app.example behind its trusted proxy at 127.0.0.1",
	(engine) => {
		Object.assign(engine.env, { "PUBLIC_URL": "https://app.example", "TRUSTED_PROXY": "127.0.0.1" });
	},
);

export const untrustedPeer = clientIp.trait("configured", "the transport peer is outside Railway's trusted proxy range", (engine) => {
	engine.proxyPeer = "203.0.113.5";
});

function emailRequest(baseUrl: string, path: string, headers: Record<string, string>) {
	return emailResponse(baseUrl, path, headers).pipe(Effect.map((response) => response.status));
}

function emailResponse(baseUrl: string, path: string, headers: Record<string, string>) {
	return Effect.promise(async () => {
		const response = await fetch(`${baseUrl}/api/auth/${path}/email`, {
			body: JSON.stringify({ email: "alice@example.test", name: "Alice", password: "story-password-123" }),
			headers: { "content-type": "application/json", origin: baseUrl, ...headers },
			method: "POST",
		});
		await response.text();
		return { cookies: response.headers.getSetCookie(), status: response.status };
	});
}
