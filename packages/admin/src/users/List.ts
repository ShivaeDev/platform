import type { Option } from "effect";
import type { DirectoryUser, UserList } from "@shivaedev/identity/users.ts";
import type { PersonActivity, PersonSummary } from "#usage/schemas.ts";

export type ListedPerson = typeof DirectoryUser.Type & { readonly usage: Option.Option<PersonSummary> };

export type UsersList = Pick<typeof UserList.Type, "next"> & {
	readonly showsUsage: boolean;
	readonly users: readonly ListedPerson[];
};

export interface PersonDetail {
	// None for a viewer who may see the people, but not what they do.
	readonly activity: Option.Option<PersonActivity>;
	readonly canChangeRoles: boolean;
	readonly canDelete: boolean;
	readonly roles: readonly string[];
	readonly user: typeof DirectoryUser.Type;
}
