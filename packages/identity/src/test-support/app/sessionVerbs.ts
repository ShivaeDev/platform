import { DateTime, type Duration, Effect, Option, Schema } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { answered, decodedErrorWords } from "@shivaedev/test-story/server/answers.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { SessionListInput } from "#signedInSessions.ts";
import { Api } from "#test/app/api.ts";
import { type Caller, type Callers, NATIVE_ORIGIN } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import { accountOf } from "#test/app/people.ts";
import { type State, started } from "#test/app/state.ts";

const Seen = Schema.fromJsonString(Schema.NullOr(Schema.Struct({ user: Schema.Struct({ email: Schema.String }) })));

interface Visits {
	readonly every: Duration.Input;
	readonly through: "a browser" | "the installed app" | "the phone's widgets";
	readonly times: number;
}

export function sessionVerbs(state: State, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	const host = started(state);
	function device(id: string) {
		return [...state.accounts].find(([, { session }]) => session === id)?.[0] ?? id;
	}
	const list = Effect.fnUntraced(function* (caller: Caller, input: typeof SessionListInput.Type) {
		return yield* (yield* client(host, headersOf(caller)))("identity.sessions.list", input);
	});
	return {
		comesBack: Effect.fnUntraced(function* (name: string, { every, through, times }: Visits) {
			const checks = through === "the phone's widgets" ? "and the session is never checked" : "before the session is checked";
			tell(`${name} comes back every ${String(every)}, ${times} times, in ${through}, where open data is read ${checks}`);
			const minted = yield* mintUser(host.declaration, { origin: host.baseUrl }, name);
			const phone = { authorization: `Bearer ${accountOf(minted).credential}`, origin: NATIVE_ORIGIN };
			const visitor = yield* httpVisitor(host.baseUrl, through === "a browser" ? {} : { headers: phone });
			yield* through === "a browser" ? visitor.seedCookies(minted.cookies) : Effect.void;
			const checked = Effect.gen(function* () {
				const response = yield* visitor.request("/api/auth/get-session");
				return Schema.decodeUnknownSync(Seen)(yield* Effect.promise(() => response.text())) === null ? "signed out" : "signed in";
			});
			const visit = Effect.gen(function* () {
				yield* TestClock.adjust(every);
				const read = yield* answered(Effect.scoped(Effect.flatMap(visitor.rpc(Api), (rpc) => Effect.as(rpc["linked.accounts"](), "signed in"))));
				return through === "the phone's widgets" ? read : yield* checked;
			});
			return yield* Effect.replicateEffect(visit, times);
		}),
		isUsed: Effect.fnUntraced(function* (label: string, after: Duration.Input) {
			tell(`${String(after)} later ${label} is used`);
			yield* TestClock.adjust(after);
			const now = yield* DateTime.nowAsDate;
			const { internalAdapter } = yield* Effect.promise(() => host.auth.$context);
			const [token = ""] = account(label).credential.split(".");
			yield* Effect.promise(() => internalAdapter.updateSession(token, { updatedAt: now }));
		}),
		listsSessions: Effect.fnUntraced(function* (caller: Caller) {
			tell(`${words(caller)} lists the sessions`);
			return yield* answered(
				Effect.map(list(caller, { limit: 100 }), ({ sessions }) =>
					sessions.map(({ expiresAt, id, lastActivityAt, startedAt, user }) => ({
						expiresAt: DateTime.formatIso(expiresAt),
						id: device(id),
						lastActivityAt: DateTime.formatIso(lastActivityAt),
						startedAt: DateTime.formatIso(startedAt),
						user: { ...user, id: named(user.id) },
					})),
				),
			);
		}),
		// A browser that a story hands a minted session, before it has made any request of its own.
		mintedVisitor: Effect.fnUntraced(function* (name: string) {
			tell(`the story kit mints ${name} from the app's declaration into the cookie jar of an HTTP visitor`);
			const { cookies } = yield* mintUser(host.declaration, { origin: host.baseUrl }, name);
			const visitor = yield* httpVisitor(host.baseUrl);
			yield* visitor.seedCookies(cookies);
			const response = yield* visitor.request("/api/auth/get-session");
			const body = yield* Effect.promise(() => response.text());
			return Schema.decodeUnknownSync(Seen)(body)?.user.email ?? "no session";
		}),
		// One session a page, with what the app does between two pages.
		pagesThroughSessions: Effect.fnUntraced(function* <E, R>(caller: Caller, between: (shown: string) => Effect.Effect<unknown, E, R>) {
			tell(`${words(caller)} pages through the sessions one by one`);
			const shown: string[] = [];
			let page = yield* list(caller, { limit: 1 });
			while (true) {
				shown.push(...page.sessions.map(({ id }) => device(id)));
				if (Option.isNone(page.next)) {
					return shown;
				}
				yield* between(shown.at(-1) ?? "");
				page = yield* list(caller, { cursor: page.next.value, limit: 1 });
			}
		}),
		providerToken: (name: string) => {
			tell(`the app asks Better Auth for ${name}'s GitHub token`);
			return Effect.promise(async () => {
				const headers = new Headers({ cookie: account(name).cookie, host: new URL(host.baseUrl).host });
				const linked = await host.auth.api.listUserAccounts({ headers });
				const gitHub = linked.find(({ providerId }) => providerId === "github");
				const { accessToken, scopes } = await host.auth.api.getAccessToken({ body: { accountId: gitHub?.id ?? "no GitHub account" }, headers });
				return { accessToken, scopes };
			});
		},
		revokes: Effect.fnUntraced(function* (caller: Caller, label: string) {
			tell(`${words(caller)} ends the session of ${label}`);
			const rpc = yield* client(host, headersOf(caller));
			const id = label === "nobody" ? "unknown-session" : account(label).session;
			return yield* answered(Effect.as(rpc("identity.sessions.revoke", { id }), "ended"), decodedErrorWords);
		}),
	};
}
