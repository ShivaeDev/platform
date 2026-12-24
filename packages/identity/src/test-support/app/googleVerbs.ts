import { Effect, Schema } from "effect";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { SignInOffers } from "#signInOffers.ts";
import type { Callers } from "#test/app/callers.ts";
import { authRequest, client } from "#test/app/clients.ts";
import { type State, started } from "#test/app/state.ts";
import { throughProvider } from "#test/app/throughProvider.ts";

const Reached = Schema.fromJsonString(Schema.Struct({ user: Schema.Struct({ id: Schema.String }) }));

export function googleVerbs(state: State, { account, headersOf, named }: Callers, tell: (line: string) => void) {
	const host = started(state);
	const profileOf = Effect.fnUntraced(function* (name: string) {
		return yield* (yield* client(host, headersOf({ cookie: name })))("identity.account.profile", undefined);
	});
	return {
		addsGoogle: Effect.fnUntraced(function* (name: string, person: string, password?: string) {
			tell(`${name} adds the Google account of ${person} ${password === undefined ? "without a password" : `with the password ${password}`}`);
			const { cookie } = account(name);
			const { refusal = "added" } = yield* throughProvider(host.baseUrl, {
				cookie,
				path: "link-social",
				person,
				provider: "google",
				...(password === undefined ? {} : { password }),
			});
			return refusal;
		}),
		googleSignIn: Effect.fnUntraced(function* (person: string) {
			tell(`${person} signs in with Google`);
			const { cookie, refusal } = yield* throughProvider(host.baseUrl, { path: "sign-in/social", person, provider: "google" });
			if (cookie === undefined) {
				return refusal;
			}
			const { body } = yield* authRequest(host, "get-session", { cookie });
			const { user } = Schema.decodeUnknownSync(Reached)(body);
			const owner = named(user.id);
			return owner === user.id ? "a new account" : `${owner}'s account`;
		}),
		removesSignIn: Effect.fnUntraced(function* (name: string, provider: string) {
			tell(`${name} removes ${provider} from the ways to sign in`);
			const { signIns } = yield* profileOf(name);
			const id = signIns.find((way) => way.name === provider)?.id ?? "no such way";
			const rpc = yield* client(host, headersOf({ cookie: name }));
			return yield* answered(Effect.as(rpc("identity.account.removeSignIn", { id }), "removed"), errorWords);
		}),
		returnsWithGoogle: Effect.fnUntraced(function* (name: string) {
			tell(`${name} signs in with Google again`);
			const { cookie = "" } = yield* throughProvider(host.baseUrl, { path: "sign-in/social", person: name, provider: "google" });
			state.accounts.set(name, { ...account(name), cookie });
		}),
		signInOffers: Effect.fnUntraced(function* () {
			tell("a visitor opens the sign-in page");
			const { body } = yield* authRequest(host, "offered-sign-ins", {});
			return Schema.decodeUnknownSync(Schema.fromJsonString(SignInOffers))(body);
		}),
		waysToSignIn: Effect.fnUntraced(function* (name: string) {
			tell(`${name} looks up the ways to sign in`);
			const { hasPassword, signIns } = yield* profileOf(name);
			return [...(hasPassword ? ["password"] : []), ...signIns.map(({ email, name: way }) => (email === null ? way : `${way} ${email}`)).toSorted()];
		}),
	};
}
