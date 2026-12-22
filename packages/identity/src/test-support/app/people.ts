import { Effect } from "effect";
import { passwordUser, signedInUser, signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { linkAccount } from "@shivaedev/test-kits/identity/adapters/providerAccounts.ts";
import { sessionCookie } from "@shivaedev/test-kits/identity/sessionCookie.ts";
import type { Host } from "#test/app/host.ts";
import { CURRENT_PASSWORD, PASSWORD_HASH } from "#test/passwords.ts";

export interface Account {
	readonly cookie: string;
	readonly credential: string;
	readonly session: string;
	readonly user: { readonly id: string; readonly name: string };
}

export function emailOf(name: string) {
	return `${name}@example.test`;
}

const GITHUB_IDS: Readonly<Record<string, string>> = { alice: "1001", bob: "1002", carol: "1003", dana: "1004", erin: "1005", owner: "1006" };

export function gitHubId(name: string) {
	const id = GITHUB_IDS[name];
	if (id === undefined) {
		throw new Error(`${name} has no GitHub account.\nhelp: Add one to GITHUB_IDS in people.ts.`);
	}
	return id;
}

export function accountOf(session: Effect.Success<ReturnType<typeof signInAgain>>): Account {
	return {
		cookie: session.headers.get("cookie") ?? "",
		credential: decodeURIComponent(sessionCookie(session.cookies)?.value ?? ""),
		session: session.session.id,
		user: { id: session.user.id, name: session.user.name },
	};
}

export function gitHubAccount(name: string) {
	return { accessToken: `${name}-github-token`, accountId: gitHubId(name), providerId: "github" };
}

export function mintGitHubMember(host: Host, name: string, fields: { readonly role?: string } = {}) {
	return Effect.map(signedInUser(host.fixtures, { ...fields, email: emailOf(name), name, providerAccounts: [gitHubAccount(name)] }), accountOf);
}

export const mintPasswordMember = Effect.fnUntraced(function* (
	host: Host,
	name: string,
	fields: { readonly emailVerified?: boolean; readonly role?: string } = {},
) {
	const person = { ...fields, email: emailOf(name), name };
	const quick = host.base.emailAndPassword?.password !== undefined;
	const { id } = yield* passwordUser(host.fixtures, quick ? { ...person, password: CURRENT_PASSWORD } : { ...person, passwordHash: PASSWORD_HASH });
	yield* linkAccount(yield* Effect.promise(() => host.fixtures.$context), id, gitHubAccount(name));
	return accountOf(yield* signInAgain(host.fixtures, id));
});
