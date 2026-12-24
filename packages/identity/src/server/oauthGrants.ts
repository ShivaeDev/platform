import { Context, type DateTime, type Effect, type Option } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { SessionUserWithProviderAccountsValue } from "#identity.ts";

export interface OauthGrant {
	readonly clientId: string;
	readonly connectedAt: DateTime.Utc;
	readonly name: string | null;
	readonly scopes: readonly string[];
}

export class OauthGrants extends Context.Service<
	OauthGrants,
	{
		readonly list: (userId: string) => Effect.Effect<readonly OauthGrant[], AuthUnavailable>;
		readonly revokeClient: (userId: string, clientId: string) => Effect.Effect<void, AuthUnavailable>;
		readonly revokeAllClients: (userId: string) => Effect.Effect<void, AuthUnavailable>;
		readonly resolveGrant: (
			grantId: string,
			userId: string,
			clientId: string,
		) => Effect.Effect<Option.Option<{ readonly user: SessionUserWithProviderAccountsValue; readonly scopes: readonly string[] }>, AuthUnavailable>;
	}
>()("@shivaedev/identity/OauthGrants") {}
