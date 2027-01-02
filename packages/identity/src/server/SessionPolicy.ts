import { Context, type Layer } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import type { AccountDeletion } from "#server/AccountDeletion.ts";
import type { NativeOrigins } from "#server/NativeOrigins.ts";
import type { OriginPolicy } from "#server/origin.ts";
import type { SessionProvider } from "#server/session.ts";

export class SessionPolicy extends Context.Service<
	SessionPolicy,
	{
		// Only the mounted sign-in knows the tables of every plugin that runs, so it brings the deletion.
		readonly accountDeletion?: Layer.Layer<AccountDeletion, never, Reactivity.Reactivity | SqlClient.SqlClient>;
		// The names that the app gave the tables and columns of its sign-in.
		readonly authTables?: {
			readonly account: Readonly<Record<"idToken" | "password" | "providerId" | "table" | "userId", string>>;
			readonly session: Readonly<Record<"createdAt" | "expiresAt" | "table" | "updatedAt" | "userId", string>>;
			readonly user: Readonly<Record<"email" | "emailVerified" | "name" | "table", string>> & { readonly isAnonymous?: string | undefined };
			readonly verification: Readonly<Record<"createdAt" | "expiresAt" | "identifier" | "table" | "updatedAt" | "value", string>>;
		};
		readonly mailsCodes?: boolean;
		readonly nativeOrigins?: NativeOrigins | undefined;
		readonly origin: OriginPolicy;
		readonly provider: SessionProvider;
		readonly roles?: RoleSet;
		readonly signInProviders?: readonly { readonly id: string; readonly name: string }[];
	}
>()("@shivaedev/identity/SessionPolicy") {}
