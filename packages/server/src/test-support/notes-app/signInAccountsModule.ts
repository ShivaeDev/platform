import { Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { signedIn } from "@shivaedev/contract/readPolicy.ts";
import { AuthUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { LinkedAccounts, SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";

const Mine = query("mine", {
	readPolicy: signedIn,
	reads: () => [],
	*run() {
		const { name } = yield* SessionUser;
		const accounts = yield* (yield* LinkedAccounts).list;
		return `${name} signs in with ${accounts.map(({ accountId, providerId }) => `${providerId} ${accountId}`).join(", ")}`;
	},
});

const SignInAccounts = defineModule({
	middleware: AuthenticatedUser,
	name: "signInAccounts",
	operations: [Mine],
	wire: { mine: { rejections: { AuthUnavailable, Unauthorized }, success: Schema.String } },
});

export const signInAccountsModule = { module: SignInAccounts } satisfies AppModule;
