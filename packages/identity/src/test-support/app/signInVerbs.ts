import { ConfigProvider, type Duration, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { answerWords } from "#test/app/answerWords.ts";
import { type Callers, requestHeaders, stored } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { signInThroughGitHub } from "#test/app/gitHub.ts";
import { startHost } from "#test/app/host.ts";
import { keepsSignUp } from "#test/app/keepsSignUp.ts";
import { latestToken } from "#test/app/latestToken.ts";
import { MEMBER_HEADER } from "#test/app/membership.ts";
import { emailOf } from "#test/app/people.ts";
import type { AppSettings } from "#test/app/settings.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

export const NEW_PASSWORD = "replacement-password";

const SignedIn = Schema.fromJsonString(
	Schema.Struct({ session: Schema.Struct({ id: Schema.String }), user: Schema.Struct({ id: Schema.String, name: Schema.String }) }),
);

interface Attempt {
	readonly from?: Readonly<Record<string, string>>;
	readonly members?: readonly string[];
	readonly on?: "the second server";
	readonly password?: string;
	readonly with?: "the link that waits";
}

function nameOf(email: string) {
	return email.slice(0, email.indexOf("@"));
}

const sessions = stored((storage) => storage.sessions);

export function signInVerbs({ auth, host, idOf, state }: Callers) {
	const page = { from: "the app" };
	return {
		agentActsFor: (name: string) => answered(host.admitsUser(idOf(name))),
		allowedAccountsBecome: (entries: string) => {
			state.settings.env.AUTH_ALLOWED_ACCOUNTS = entries;
		},
		callerLeaves: state.holds.callerLeavesAt,
		databaseConnections: () =>
			Effect.flatMap(SqlClient.SqlClient, (sql) => sql`select pid from pg_stat_activity where datname = current_database()`).pipe(
				Effect.map((connections) => connections.length),
			),
		directSignIn: (name: string) =>
			Effect.promise(async () => {
				const response = await host.auth.api.signInEmail({
					asResponse: true,
					body: { email: emailOf(name), password: CURRENT_PASSWORD },
					headers: { host: new URL(host.baseUrl).host },
				});
				return answerWords(response.status, await response.text(), "signed in");
			}),
		gitHubConsentEnds: () => state.gitHub?.refuseConsent() ?? Effect.die("The story has no GitHub"),
		gitHubSignIn: Effect.fnUntraced(function* (name: string, comesBackAfter?: Duration.Duration) {
			const { cookie, refusal } = yield* signInThroughGitHub(host.baseUrl, name, comesBackAfter);
			if (cookie === undefined) {
				return refusal;
			}
			const { session, user } = Schema.decodeUnknownSync(SignedIn)((yield* authRequest(host, "get-session", { cookie })).body);
			state.accounts.set(name, { cookie, credential: "", session: session.id, user });
			return "signed in";
		}),
		losesImageColumn: () => stored((storage) => storage.omitImageColumn),
		passwordSignIn: Effect.fnUntraced(function* (name: string, { from, members, on, password = CURRENT_PASSWORD, with: waiting }: Attempt = {}) {
			const server = on === undefined ? host : (state.secondHost ?? host);
			const headers = {
				origin: server.baseUrl,
				...requestHeaders(`${name}-signs-in`),
				...(members === undefined ? {} : { [MEMBER_HEADER]: members.join(",") }),
				...from,
			};
			const { body, status } = yield* authRequest(server, "sign-in/email", headers, {
				...(waiting === undefined ? {} : { confirmationToken: latestToken(state, "ConfirmAccount") }),
				email: emailOf(name),
				password,
			});
			return answerWords(status, body, "signed in");
		}),
		postsToAuth: (bytes: number) =>
			Effect.promise(async () => {
				const headers = { "content-type": "application/json", origin: host.baseUrl };
				return (
					await fetch(`${host.baseUrl}/api/auth/sign-in/email`, {
						body: new Uint8Array(bytes),
						headers,
						method: "POST",
					})
				).status;
			}),
		// Every lookup throws an error that carries a token, a password and a cookie.
		providerFails: () => {
			host.lookups.provider = "down";
		},
		secondsToWait: Effect.fnUntraced(function* (name: string, later: Duration.Input) {
			yield* TestClock.adjust(later);
			const { headers } = yield* auth("sign-in/email", page, { email: emailOf(name), password: CURRENT_PASSWORD });
			return headers.get("x-retry-after");
		}),
		sessionAddresses: () =>
			Effect.map(sessions, (all) => all.flatMap(({ email, ipAddress }) => (ipAddress ? [`${nameOf(email)} at ${ipAddress}`] : [])).toSorted()),
		// The session ends after the app has read it and before it reads the linked accounts.
		sessionEndsDuringAccountRead: () => {
			host.lookups.sessionEndsBeforeAccounts = true;
		},
		sessionHolders: () => Effect.map(sessions, (all) => [...new Set(all.map(({ email }) => nameOf(email)))]),
		signUp: Effect.fnUntraced(function* (name: string, fields: Readonly<Record<string, string>> = {}) {
			const { body, headers, status } = yield* auth("sign-up/email", page, { ...fields, email: emailOf(name), name, password: CURRENT_PASSWORD });
			keepsSignUp(state, name, headers);
			return answerWords(status, body, "signed up");
		}),
		startsWith: ({ env = {}, ...change }: Partial<Omit<AppSettings, "env">> & { readonly env?: Readonly<Record<string, string | undefined>> }) =>
			startHost({ ...state.settings, ...change, env: { ...state.settings.env, ...env } }).pipe(
				Effect.provideService(ProcessConfigProvider, ConfigProvider.fromEnvRecord({ "NODE_ENV": "test", ...env })),
				Effect.match({
					onFailure: (error) => (typeof error === "string" ? error : `${errorWords(error)}: ${error.message.replaceAll(/\s+/gu, " ")}`),
					onSuccess: () => "started",
				}),
			),
		storedUsers: () =>
			Effect.map(
				stored(({ users }) => users),
				(users) => users.map(({ name }) => name),
			),
	};
}
