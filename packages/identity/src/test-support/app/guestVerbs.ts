import { createAuthClient } from "better-auth/client";
import { anonymousClient } from "better-auth/client/plugins";
import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { preferencesPlugin } from "#client/preferencesPlugin.ts";
import { startGuest } from "#client/startGuest.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import { eraseOldGuests } from "#server/better-auth/eraseOldGuests.ts";
import { inHost } from "#test/app/accountDataVerbs.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";

const Guest = Schema.fromJsonString(Schema.Struct({ user: Schema.Struct({ email: Schema.String, id: Schema.String, name: Schema.String }) }));

export function guestVerbs({ account, auth, headersOf, host, idOf, named, state }: Callers) {
	function guestWith(cookie: string) {
		return Effect.map(authRequest(host, "get-session", { cookie }), ({ body }) => Schema.decodeUnknownSync(Guest)(body).user);
	}
	return {
		accountHolders: (...names: string[]) => Effect.map(host.directory.accountHolders(names.map(idOf)), (ids) => [...ids].map(named)),
		asksToResetGuest: Effect.fnUntraced(function* (name: string) {
			const { email } = yield* guestWith(account(name).cookie);
			return (yield* auth("request-password-reset", { from: "the app" }, { email })).status;
		}),
		notesOf: (name: string) =>
			Effect.map(readSql(Schema.Struct({ title: Schema.String }))`select title from notes where user_id = ${idOf(name)}`, (rows) =>
				rows.map(({ title }) => title),
			),
		// The hourly cleaning erases the guests who are a day old.
		oldGuestsGo: () => inHost(host, Effect.provideService(eraseOldGuests(host.declaration), AccountDeletion, host.deletion)),
		rolesToGive: () => host.directory.roles(),
		// A story calls the new guest by the given name from here on.
		triesTheApp: Effect.fnUntraced(function* (name: string, caller: Caller = {}) {
			let cookie: string | undefined;
			const fetchOptions = {
				headers: headersOf({ from: "the app", ...caller }),
				onSuccess: ({ response }: { readonly response: Response }) => {
					cookie = response.headers.get("set-cookie")?.split(";")[0];
				},
			};
			const client = createAuthClient({ "baseURL": host.baseUrl, fetchOptions, plugins: [anonymousClient(), preferencesPlugin()] });
			const answer = yield* startGuest(client)
				.run({})
				.pipe(Effect.match({ onFailure: ({ _tag, code }) => `${_tag} ${code}`, onSuccess: () => "in the app" }));
			if (cookie !== undefined) {
				state.accounts.set(name, { cookie, credential: "", session: "", user: yield* guestWith(cookie) });
			}
			return answer;
		}),
	};
}
