import { Option, Schema } from "effect";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { AssignRoles, DeleteUsers } from "@shivaedev/identity/roles.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { UserListInput, userKeys } from "@shivaedev/identity/users.ts";
import { adminUsersWire } from "#generated/Users.ts";
import { ReadUsage, ReadUsers } from "#permissions.ts";
import { readActivity, readSummaries } from "#server/usage/reads.ts";
import { changeUserRole, deleteUser, listUsers } from "#server/users.ts";
import { usageKeys } from "#usage/keys.ts";
import type { PersonSummary } from "#usage/schemas.ts";
import type { PersonDetail, UsersList } from "#users/List.ts";

const ListUsers = query("list", {
	payload: UserListInput.fields,
	reads: () => [userKeys.list, usageKeys.list],
	*run(input) {
		const user = yield* SessionUser;
		const showsUsage = hasPermission(user.permissions, ReadUsage);
		const { next, users } = yield* listUsers(input);
		const usage = showsUsage && users.length > 0 ? yield* readSummaries(users.map(({ id }) => id)) : new Map<string, PersonSummary>();
		const list: UsersList = {
			next,
			showsUsage,
			users: users.map((person) => ({ ...person, usage: Option.fromUndefinedOr(usage.get(person.id)) })),
		};
		return list;
	},
});

const ReadPerson = query("person", {
	payload: { userId: Schema.String.annotate({ sensitive: true }) },
	reads: ({ userId }) => [userKeys.item(userId), usageKeys.list],
	*run({ userId }) {
		const viewer = yield* SessionUser;
		const directory = yield* UserDirectory;
		const detail: PersonDetail = {
			activity: hasPermission(viewer.permissions, ReadUsage) ? Option.some(yield* readActivity(userId)) : Option.none(),
			canChangeRoles: hasPermission(viewer.permissions, AssignRoles),
			// People delete their own account from their account settings, where it asks for their password.
			canDelete: hasPermission(viewer.permissions, DeleteUsers) && userId !== viewer.id,
			roles: yield* directory.roles(),
			user: yield* directory.user(userId),
		};
		return detail;
	},
});

const ChangeRole = command("changeRole", {
	payload: { role: Schema.String, userId: Schema.String.annotate({ sensitive: true }) },
	*run(input) {
		yield* changeUserRole(input);
	},
});

const DeleteUser = command("delete", {
	payload: { userId: Schema.String.annotate({ sensitive: true }) },
	*run(input) {
		yield* deleteUser(input);
	},
});

export const Users = defineModule({
	middleware: permissionMiddleware(ReadUsers),
	name: "admin.users",
	operations: [ListUsers, ReadPerson, ChangeRole, DeleteUser],
	wire: adminUsersWire,
});
