import { Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { signedIn } from "@shivaedev/contract/readPolicy.ts";
import { AuthUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { SessionUserWithProviderAccounts } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUserWithProviderAccounts } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";

const Mine = query("mine", {
	readPolicy: signedIn,
	reads: () => [],
	*run() {
		const { name, providerAccounts } = yield* SessionUserWithProviderAccounts;
		const accounts = yield* providerAccounts;
		return `${name} signs in with ${accounts.map(({ accountId, providerId }) => `${providerId} ${accountId}`).join(", ")}`;
	},
});

const SignInAccounts = defineModule({
	middleware: AuthenticatedUserWithProviderAccounts,
	name: "signInAccounts",
	operations: [Mine],
	wire: { mine: { rejections: { AuthUnavailable, Unauthorized }, success: Schema.String } },
});

export const signInAccountsModule = { module: SignInAccounts } satisfies AppModule;
