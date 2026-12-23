import { createAuthClient } from "better-auth/react";
import { type Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { browserQueryStorage } from "@shivaedev/contract/adapters/browserQueryStorage.ts";
import type { AuthFailure } from "@shivaedev/identity/client/AuthFailure.ts";
import { type AccountClient, accountClient } from "@shivaedev/identity/client/account.ts";
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { browserSessionMemory } from "@shivaedev/identity/client/adapters/browserSessionMemory.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { authAction } from "@shivaedev/react/client/authAction.ts";
import { authSession, type SessionRuntime } from "@shivaedev/react/client/authSession.ts";
import { hostOrigin } from "@shivaedev/react/client/hostOrigin.ts";
import type { Credentials } from "#client/Credentials.ts";

export type AppSession = PermissionSession & { readonly user: { readonly id: string }; readonly session?: { readonly id: string } };

export interface AuthActions {
	readonly resetPassword: AccountClient["resetPassword"];
	readonly signOut: Atom.AtomResultFn<void, unknown, Effect.Error<ReturnType<AccountClient["signOut"]["run"]>>>;
	readonly submit: Atom.AtomResultFn<{ readonly mode: "sign-in" | "sign-up"; readonly credentials: Credentials }, unknown, AuthFailure>;
}

// One Layer for both, so every wipe of the remembered session also wipes the stored query results.
export const deviceStorage = Layer.merge(browserSessionMemory, browserQueryStorage);

export function makeAuth(
	options: {
		readonly fetchOptions?: NonNullable<Parameters<typeof createAuthClient>[0]>["fetchOptions"];
		readonly runtime?: SessionRuntime | undefined;
	} = {},
) {
	const client = createAuthClient({ "baseURL": hostOrigin(), ...("fetchOptions" in options ? { fetchOptions: options.fetchOptions } : {}) });
	const session = authSession(
		readSession((signal) => client.getSession({ fetchOptions: { signal } })),
		{ remember: deviceStorage, runtime: options.runtime },
	);
	const account = accountClient(client);
	const actions: AuthActions = {
		resetPassword: account.resetPassword,
		signOut: Atom.fn<void>()(() => session.signOut(account.signOut.run({}))),
		submit: authAction(
			authCall(({ mode, credentials }, signal) =>
				mode === "sign-up"
					? client.signUp.email(credentials, { signal })
					: client.signIn.email({ email: credentials.email, password: credentials.password }, { signal }),
			),
		),
	};
	return { actions, client, session };
}

export type Auth = ReturnType<typeof makeAuth>;
