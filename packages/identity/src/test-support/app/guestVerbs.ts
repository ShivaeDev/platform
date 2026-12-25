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
import { type State, started } from "#test/app/state.ts";

const Guest = Schema.fromJsonString(Schema.Struct({ user: Schema.Struct({ email: Schema.String, id: Schema.String, name: Schema.String }) }));

export function guestVerbs(state: State, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	const host = started(state);
	const emailOfGuest = Effect.fnUntraced(function* (name: string) {
		const { body } = yield* authRequest(host, "get-session", { cookie: account(name).cookie });
		return Schema.decodeUnknownSync(Guest)(body).user;
	});
	return {
		accountHolders: (...names: string[]) =>
			Effect.map(host.directory.accountHolders(names.map((name) => account(name).user.id)), (ids) => [...ids].map(named)),
		asksToResetGuest: Effect.fnUntraced(function* (name: string) {
			tell(`somebody asks for a new password at the address of ${name}`);
			const { email } = yield* emailOfGuest(name);
			return (yield* authRequest(host, "request-password-reset", headersOf({ from: "the app" }), { email })).status;
		}),
		notesOf: Effect.fnUntraced(function* (name: string) {
			const rows = yield* readSql(Schema.Struct({ title: Schema.String }))`select title from notes where user_id = ${account(name).user.id}`;
			return rows.map(({ title }) => title);
		}),
		oldGuestsGo: () => {
			tell("the hourly cleaning erases the guests who are a day old");
			return inHost(host, Effect.provideService(eraseOldGuests(host.declaration), AccountDeletion, host.deletion));
		},
		rolesToGive: () => host.directory.roles(),
		triesTheApp: Effect.fnUntraced(function* (name: string, caller: Caller = {}) {
			tell(`${words(caller)} tries the app, and is called ${name} from here on`);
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
				state.accounts.set(name, { cookie, credential: "", session: "", user: { id: name, name } });
				state.accounts.set(name, { cookie, credential: "", session: "", user: yield* emailOfGuest(name) });
			}
			return answer;
		}),
	};
}
