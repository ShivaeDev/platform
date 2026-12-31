import { DateTime, type Duration, Effect, Option, Schema } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { answered, decodedErrorWords } from "@shivaedev/test-story/server/answers.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { Api } from "#test/app/api.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { accountOf } from "#test/app/people.ts";
import { NATIVE_ORIGIN } from "#test/app/settings.ts";

const Seen = Schema.fromJsonString(Schema.NullOr(Schema.Struct({ user: Schema.Struct({ email: Schema.String }) })));

interface Visits {
	readonly every: Duration.Input;
	readonly through: "a browser" | "the installed app" | "the phone's widgets";
	readonly times: number;
}

export function sessionVerbs({ account, answerTo, host, named, rpc, state }: Callers) {
	function device(id: string) {
		return [...state.accounts].find(([, { session }]) => session === id)?.[0] ?? id;
	}
	const visitorOf = Effect.fnUntraced(function* (name: string, through: Visits["through"]) {
		const minted = yield* mintUser(host.declaration, { origin: host.baseUrl }, name);
		const phone = { authorization: `Bearer ${accountOf(minted).credential}`, origin: NATIVE_ORIGIN };
		const visitor = yield* httpVisitor(host.baseUrl, through === "a browser" ? {} : { headers: phone });
		yield* through === "a browser" ? visitor.seedCookies(minted.cookies) : Effect.void;
		const user = Effect.gen(function* () {
			const response = yield* visitor.request("/api/auth/get-session");
			return Schema.decodeUnknownSync(Seen)(yield* Effect.promise(() => response.text()))?.user;
		});
		return { user, visitor };
	});
	return {
		// Each visit reads open data. A page also checks its session; the phone's widgets never do.
		comesBack: Effect.fnUntraced(function* (name: string, { every, through, times }: Visits) {
			const { user, visitor } = yield* visitorOf(name, through);
			const visit = Effect.gen(function* () {
				yield* TestClock.adjust(every);
				const read = yield* answered(Effect.scoped(Effect.flatMap(visitor.rpc(Api), (ask) => Effect.as(ask["linked.accounts"](), "signed in"))));
				if (through === "the phone's widgets") {
					return read;
				}
				return (yield* user) === undefined ? "signed out" : "signed in";
			});
			return yield* Effect.replicateEffect(visit, times);
		}),
		isUsed: Effect.fnUntraced(function* (label: string, after: Duration.Input) {
			yield* TestClock.adjust(after);
			const updatedAt = yield* DateTime.nowAsDate;
			const { internalAdapter } = yield* Effect.promise(() => host.auth.$context);
			const [token = ""] = account(label).credential.split(".");
			yield* Effect.promise(() => internalAdapter.updateSession(token, { updatedAt }));
		}),
		listsSessions: (caller: Caller) =>
			answerTo(caller, (ask) =>
				Effect.map(ask("identity.sessions.list", { limit: 100 }), ({ sessions }) =>
					sessions.map(({ expiresAt, id, lastActivityAt, startedAt, user }) => ({
						expiresAt: DateTime.formatIso(expiresAt),
						id: device(id),
						lastActivityAt: DateTime.formatIso(lastActivityAt),
						startedAt: DateTime.formatIso(startedAt),
						user: { ...user, id: named(user.id) },
					})),
				),
			),
		// Whom a browser is that a story hands a minted session, before it has made any request of its own.
		mintedVisitor: (name: string) =>
			Effect.map(
				Effect.flatMap(visitorOf(name, "a browser"), ({ user }) => user),
				(user) => user?.email ?? "no session",
			),
		pagesThroughSessions: <E, R>(caller: Caller, between: (shown: string) => Effect.Effect<unknown, E, R>) =>
			rpc(caller, (ask) =>
				Effect.gen(function* () {
					const shown: string[] = [];
					let page = yield* ask("identity.sessions.list", { limit: 1 });
					while (true) {
						shown.push(...page.sessions.map(({ id }) => device(id)));
						if (Option.isNone(page.next)) {
							return shown;
						}
						yield* between(shown.at(-1) ?? "");
						page = yield* ask("identity.sessions.list", { cursor: page.next.value, limit: 1 });
					}
				}),
			),
		providerToken: (name: string) =>
			Effect.promise(async () => {
				const headers = new Headers({ cookie: account(name).cookie, host: new URL(host.baseUrl).host });
				const linked = await host.auth.api.listUserAccounts({ headers });
				const gitHub = linked.find(({ providerId }) => providerId === "github");
				const { accessToken, scopes } = await host.auth.api.getAccessToken({ body: { accountId: gitHub?.id ?? "no GitHub account" }, headers });
				return { accessToken, scopes };
			}),
		revokes: (caller: Caller, label: string) => {
			const id = label === "nobody" ? "unknown-session" : account(label).session;
			return answerTo(caller, (ask) => Effect.as(ask("identity.sessions.revoke", { id }), "ended"), { words: decodedErrorWords });
		},
	};
}
