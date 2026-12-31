import { Effect, Schema } from "effect";
import { SignInOffers } from "#signInOffers.ts";
import type { Callers } from "#test/app/callers.ts";
import { authRequest } from "#test/app/clients.ts";
import { throughProvider } from "#test/app/throughProvider.ts";

const Reached = Schema.fromJsonString(Schema.Struct({ user: Schema.Struct({ id: Schema.String }) }));

export function googleVerbs({ account, answerTo, auth, host, named, rpc, state }: Callers) {
	function profileOf(name: string) {
		return rpc({ cookie: name }, (ask) => ask("identity.account.profile", undefined));
	}
	function throughGoogle(person: string) {
		return throughProvider(host.baseUrl, { path: "sign-in/social", person, provider: "google" });
	}
	return {
		addsGoogle: (name: string, person: string, password?: string) =>
			throughProvider(host.baseUrl, {
				cookie: account(name).cookie,
				path: "link-social",
				person,
				provider: "google",
				...(password === undefined ? {} : { password }),
			}).pipe(Effect.map(({ refusal = "added" }) => refusal)),
		googleSignIn: Effect.fnUntraced(function* (person: string) {
			const { cookie, refusal } = yield* throughGoogle(person);
			if (cookie === undefined) {
				return refusal;
			}
			const { user } = Schema.decodeUnknownSync(Reached)((yield* authRequest(host, "get-session", { cookie })).body);
			const owner = named(user.id);
			return owner === user.id ? "a new account" : `${owner}'s account`;
		}),
		removesSignIn: Effect.fnUntraced(function* (name: string, provider: string) {
			const { signIns } = yield* profileOf(name);
			const id = signIns.find((way) => way.name === provider)?.id ?? "no such way";
			return yield* answerTo({ cookie: name }, (ask) => Effect.as(ask("identity.account.removeSignIn", { id }), "removed"));
		}),
		returnsWithGoogle: Effect.fnUntraced(function* (name: string) {
			const { cookie = "" } = yield* throughGoogle(name);
			state.accounts.set(name, { ...account(name), cookie });
		}),
		signInOffers: () => Effect.map(auth("offered-sign-ins", {}), ({ body }) => Schema.decodeUnknownSync(Schema.fromJsonString(SignInOffers))(body)),
		waysToSignIn: (name: string) =>
			Effect.map(profileOf(name), ({ hasPassword, signIns }) => [
				...(hasPassword ? ["password"] : []),
				...signIns.map(({ email, name: way }) => (email === null ? way : `${way} ${email}`)).toSorted(),
			]),
	};
}
