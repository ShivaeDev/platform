import { Schema } from "effect";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { AssignRoles, DeleteUsers } from "@shivaedev/identity/roles.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { UserListInput, userKeys } from "@shivaedev/identity/users.ts";
import { adminUsersWire } from "#generated/Users.ts";
import { ReadUsers } from "#permissions.ts";
import { changeUserRole, deleteUser, listUsers } from "#server/users.ts";
import type { UsersList } from "#users/List.ts";

const ListUsers = query("list", {
	payload: UserListInput.fields,
	reads: () => [userKeys.list],
	*run(input) {
		const user = yield* SessionUser;
		const list: UsersList = {
			...(yield* listUsers(input)),
			canChangeRoles: hasPermission(user.permissions, AssignRoles),
			canDeleteUsers: hasPermission(user.permissions, DeleteUsers),
			roles: yield* (yield* UserDirectory).roles(),
			viewerId: user.id,
		};
		return list;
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
	operations: [ListUsers, ChangeRole, DeleteUser],
	wire: adminUsersWire,
});
