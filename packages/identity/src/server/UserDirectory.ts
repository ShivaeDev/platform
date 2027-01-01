import { Context, type DateTime, type Effect } from "effect";
import type { AuthUnavailable, NotFound } from "@shivaedev/errors/taxonomy.ts";
import type { LastRoleAssigner } from "#roles.ts";
import type { AccountDeletion } from "#server/AccountDeletion.ts";
import type { DirectoryUser, UserList, UserListInput } from "#users.ts";

export class UserDirectory extends Context.Service<
	UserDirectory,
	{
		// Those among the ids who have an account of their own: neither a guest nor somebody who left.
		readonly accountHolders: (userIds: Iterable<string>) => Effect.Effect<ReadonlySet<string>, AuthUnavailable>;
		// The confirmed email addresses of those who have an account of their own. One that nobody confirmed may belong to a stranger, so the app must not write there.
		readonly addresses: (userIds: Iterable<string>) => Effect.Effect<ReadonlyMap<string, string>, AuthUnavailable>;
		readonly list: (input: typeof UserListInput.Type) => Effect.Effect<typeof UserList.Type, AuthUnavailable>;
		readonly user: (userId: string) => Effect.Effect<typeof DirectoryUser.Type, AuthUnavailable | NotFound>;
		readonly signUpsSince: (time: DateTime.Utc) => Effect.Effect<ReadonlyMap<string, DateTime.Utc>, AuthUnavailable>;
		readonly role: (userId: string) => Effect.Effect<string, AuthUnavailable | NotFound>;
		readonly roles: () => Effect.Effect<readonly string[]>;
		readonly assignRole: (userId: string, role: string) => Effect.Effect<boolean, AuthUnavailable | NotFound | LastRoleAssigner>;
		readonly deleteUser: (userId: string) => Effect.Effect<void, AuthUnavailable | NotFound | LastRoleAssigner, AccountDeletion>;
		readonly names: <Id extends string | null>(userIds: Iterable<Id>) => Effect.Effect<ReadonlyMap<Id, string>, AuthUnavailable>;
	}
>()("@shivaedev/identity/UserDirectory") {}
