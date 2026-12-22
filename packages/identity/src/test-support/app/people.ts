import { Effect } from "effect";
import { passwordUser, signedInUser, signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { sessionCookie } from "@shivaedev/test-kits/identity/sessionCookie.ts";
import type { Host } from "#test/app/host.ts";
import { PASSWORD_HASH } from "#test/passwords.ts";

export interface Account {
	readonly cookie: string;
	readonly credential: string;
	readonly user: { readonly id: string; readonly name: string };
}

export function emailOf(name: string) {
	return `${name}@example.test`;
}

function accountOf(session: Effect.Success<ReturnType<typeof signInAgain>>): Account {
	return {
		cookie: session.headers.get("cookie") ?? "",
		credential: decodeURIComponent(sessionCookie(session.cookies)?.value ?? ""),
		user: { id: session.user.id, name: session.user.name },
	};
}

export function mintGitHubMember(host: Host, name: string) {
	const github = { accessToken: `${name}-github-token`, accountId: `${name}-github`, providerId: "github" };
	return Effect.map(signedInUser(host.auth, { email: emailOf(name), name, providerAccounts: [github] }), accountOf);
}

export function mintPasswordMember(host: Host, name: string) {
	return passwordUser(host.auth, { email: emailOf(name), name, passwordHash: PASSWORD_HASH }).pipe(
		Effect.flatMap(({ id }) => signInAgain(host.auth, id)),
		Effect.map(accountOf),
	);
}
