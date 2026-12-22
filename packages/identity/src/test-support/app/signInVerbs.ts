import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Duration, Effect, Predicate, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { type Callers, requestHeaders, traceOf } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { signInThroughGitHub } from "#test/app/gitHub.ts";
import type { HoldPoint } from "#test/app/held.ts";
import { type Host, startHost } from "#test/app/host.ts";
import { MEMBER_HEADER } from "#test/app/membership.ts";
import { emailOf } from "#test/app/people.ts";
import type { AppSettings } from "#test/app/settings.ts";
import { type State, started } from "#test/app/state.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

export const NEW_PASSWORD = "replacement-password";

const SignedIn = Schema.fromJsonString(
	Schema.Struct({ session: Schema.Struct({ id: Schema.String }), user: Schema.Struct({ id: Schema.String, name: Schema.String }) }),
);
const Visit = Schema.fromJsonString(Schema.Struct({ status: Schema.Number, warnings: Schema.Array(Schema.String) }));
const PROVIDER_FAILED = "Authentication provider failed";

interface Attempt {
	readonly from?: Readonly<Record<string, string>>;
	readonly members?: readonly string[];
	readonly on?: "the second server";
	readonly password?: string;
}

export function answerWords(status: number, body: string, accepted: string) {
	if (status === HttpStatus.fromLiteral("OK")) {
		return accepted;
	}
	const reply: unknown = body.startsWith("{") ? JSON.parse(body) : body;
	return Predicate.hasProperty(reply, "code") ? String(reply.code) : `HTTP ${status}`;
}

function nameOf(email: string) {
	return email.slice(0, email.indexOf("@"));
}

export function signInVerbs(state: State, { account, named }: Callers, tell: (line: string) => void) {
	const host = started(state);
	function serverOf({ on }: Attempt): Host {
		return on === undefined ? host : (state.secondHost ?? host);
	}
	const emails = Effect.map(
		Effect.flatMap(authTestDatabase, (storage) => storage.sessions),
		(sessions) => sessions.map(({ email }) => nameOf(email)),
	);
	const passwordSignIn = Effect.fnUntraced(function* (name: string, attempt: Attempt = {}) {
		tell(`${name} signs in with a password${attempt.on === undefined ? "" : ` on ${attempt.on}`} ${JSON.stringify(attempt.from ?? {})}`);
		const { baseUrl } = serverOf(attempt);
		const headers = {
			origin: baseUrl,
			...requestHeaders(`${name}-signs-in`),
			...(attempt.members === undefined ? {} : { [MEMBER_HEADER]: attempt.members.join(",") }),
			...attempt.from,
		};
		const { body, status } = yield* authRequest(serverOf(attempt), "sign-in/email", headers, {
			email: emailOf(name),
			password: attempt.password ?? CURRENT_PASSWORD,
		});
		return answerWords(status, body, "signed in");
	});
	const gitHubSignIn = Effect.fnUntraced(function* (name: string, waits?: Duration.Duration) {
		tell(`${name} signs in with GitHub${waits === undefined ? "" : ` and comes back after ${Duration.format(waits)}`}`);
		const answer = yield* signInThroughGitHub(host.baseUrl, name, waits);
		if (answer.cookie === undefined) {
			return answer.refusal;
		}
		const { body } = yield* authRequest(host, "get-session", { cookie: answer.cookie });
		const { session, user } = Schema.decodeUnknownSync(SignedIn)(body);
		state.accounts.set(name, { cookie: answer.cookie, credential: "", session: session.id, user });
		return "signed in";
	});
	return {
		addressSources: () =>
			Effect.sync(() =>
				host.receiver.spans.flatMap(({ attributes }) =>
					attributes.filter(({ key }) => key.startsWith("auth.rate_limit")).map(({ key, value }) => `${key}: ${value.stringValue}`),
				),
			),
		agentActsFor: (name: string) => {
			tell(`an agent with a grant of ${name}'s calls the app`);
			return answered(host.admitsUser(account(name).user.id));
		},
		allowedAccountsBecome: (entries: string) =>
			Effect.sync(() => {
				tell(`the operator sets AUTH_ALLOWED_ACCOUNTS to ${JSON.stringify(entries)}`);
				state.settings.env.AUTH_ALLOWED_ACCOUNTS = entries;
			}),
		callerLeaves: <A, E, R>(point: HoldPoint, call: Effect.Effect<A, E, R>) => {
			tell(`the app waits at ${point}, and its caller leaves`);
			return state.holds.callerLeavesAt(point, call);
		},
		databaseConnections: () =>
			Effect.flatMap(SqlClient.SqlClient, (sql) => sql`select pid from pg_stat_activity where datname = current_database()`).pipe(
				Effect.map((connections) => connections.length),
			),
		directSignIn: (name: string) => {
			tell(`${name} signs in through auth.api, outside any request`);
			return Effect.promise(async () => {
				const response = await host.auth.api.signInEmail({
					asResponse: true,
					body: { email: emailOf(name), password: CURRENT_PASSWORD },
					headers: { host: new URL(host.baseUrl).host },
				});
				return answerWords(response.status, await response.text(), "signed in");
			});
		},
		failedRequests: () =>
			Effect.sync(() => host.receiver.spans.filter(({ kind, status }) => kind === 2 && status?.code === 2).map(({ status }) => status?.message)),
		gitHubConsentEnds: () => {
			tell("from now on nobody consents at GitHub");
			return state.gitHub?.refuseConsent() ?? Effect.die("The story has no GitHub");
		},
		gitHubSignIn,
		imageColumnIsMissing: () => {
			tell("the user table lacks the image column that Better Auth needs");
			return Effect.flatMap(authTestDatabase, (storage) => storage.omitImageColumn);
		},
		// Each line that carries the message, with the request it belongs to and whether it stands in that request's trace.
		logged: (message: string) =>
			Effect.sync(() =>
				host.logs
					.filter((log) => [log.message].flat()[0] === message)
					.map(({ annotations, traceId }) => ({
						method: annotations["rpc.method"],
						requestId: annotations.requestId,
						traced: traceId === traceOf(String(annotations.requestId)),
						user: annotations.name ?? named(String(annotations.userId)),
					})),
			),
		loggedFailures: () =>
			Effect.sync(() =>
				host.logs
					.map(({ message }) => (Array.isArray(message) ? message : []))
					.filter(([line]) => line === PROVIDER_FAILED)
					.map(([, failure]) => ({ cause: failure?.cause?.message, cookie: failure?.cookie, message: failure?.message })),
			),
		passwordSignIn,
		postsToAuth: (bytes: number) => {
			tell(`a visitor posts ${bytes} bytes to the sign-in route`);
			return Effect.promise(() =>
				fetch(`${host.baseUrl}/api/auth/sign-in/email`, {
					body: new Uint8Array(bytes),
					headers: { "content-type": "application/json", origin: host.baseUrl },
					method: "POST",
				}),
			).pipe(Effect.map(({ status }) => status));
		},
		productionVisit: (env: Readonly<Record<string, string>>) =>
			Effect.gen(function* () {
				tell(`a visitor comes to the app in production with ${JSON.stringify(env)}`);
				const script = fileURLToPath(import.meta.resolve("#test/app/production.ts"));
				const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", script], {
					env: { "BETTER_AUTH_SECRET": "production-story-secret-with-at-least-32-characters", "NODE_ENV": "production", ...env },
				});
				return exitCode === 0 ? Schema.decodeUnknownSync(Visit)(stdout) : stderr;
			}).pipe(Effect.provide(NodeServices.layer)),
		providerFails: () =>
			Effect.sync(() => {
				tell("the authentication provider throws an error that carries a token, a password and a cookie");
				host.lookups.provider = "down";
			}),
		requestReset: (name: string) =>
			Effect.gen(function* () {
				tell(`${name} asks for a password reset`);
				yield* authRequest(host, "request-password-reset", { origin: host.baseUrl }, { email: emailOf(name) });
			}),
		resetPassword: (name: string, members: readonly string[]) =>
			Effect.gen(function* () {
				tell(`${name} resets the password in a request that names ${members.join(", ")} as members`);
				const token = state.resets.tokens.get(name) ?? "no token arrived";
				const headers = { origin: host.baseUrl, [MEMBER_HEADER]: members.join(",") };
				const { body, status } = yield* authRequest(host, "reset-password", headers, { newPassword: NEW_PASSWORD, token });
				return answerWords(status, body, "changed");
			}),
		resetSteps: () => Effect.sync(() => [...state.resets.steps]),
		revokesUnlisted: () => {
			tell("the app ends the sessions of everyone the list leaves out");
			return answered(host.revokeUnadmitted);
		},
		secondsToWait: Effect.fnUntraced(function* (name: string, later: Duration.Input) {
			tell(`${String(later)} later ${name} signs in once more`);
			yield* TestClock.adjust(later);
			const { headers } = yield* authRequest(host, "sign-in/email", { origin: host.baseUrl }, { email: emailOf(name), password: CURRENT_PASSWORD });
			return headers.get("x-retry-after");
		}),
		sessionAddresses: () =>
			Effect.map(
				Effect.flatMap(authTestDatabase, (storage) => storage.sessions),
				(sessions) => sessions.flatMap(({ email, ipAddress }) => (ipAddress ? [`${nameOf(email)} at ${ipAddress}`] : [])),
			),
		sessionEndsDuringAccountRead: () =>
			Effect.sync(() => {
				tell("the session ends after the app has read it and before it reads the linked accounts");
				host.lookups.sessionEndsBeforeAccounts = true;
			}),
		sessionHolders: () => Effect.map(emails, (names) => [...new Set(names)]),
		signUp: (name: string, fields: Readonly<Record<string, string>> = {}) =>
			Effect.gen(function* () {
				tell(`${name} signs up with an email address and a password ${JSON.stringify(fields)}`);
				const { body, status } = yield* authRequest(
					host,
					"sign-up/email",
					{ origin: host.baseUrl },
					{ ...fields, email: emailOf(name), name, password: CURRENT_PASSWORD },
				);
				return answerWords(status, body, "signed up");
			}),
		startsWith: ({ env = {}, ...change }: Partial<Omit<AppSettings, "env">> & { readonly env?: Readonly<Record<string, string | undefined>> }) =>
			Effect.gen(function* () {
				tell(`the app starts with ${JSON.stringify({ env, ...change })}`);
				const settings = { ...state.settings, ...change, env: { ...state.settings.env, ...env } };
				return yield* startHost(settings).pipe(
					Effect.as("started"),
					Effect.catch((error) =>
						Effect.succeed(typeof error === "string" ? error : `${errorWords(error)}: ${error.message.replaceAll(/\s+/gu, " ")}`),
					),
				);
			}),
		storedUsers: () =>
			Effect.map(
				Effect.flatMap(authTestDatabase, (storage) => storage.users),
				(users) => users.map(({ name }) => name),
			),
	};
}
