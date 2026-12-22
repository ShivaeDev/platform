import { FakeUsers } from "#generated/test-support/FakeUsers.ts";
import { adminPage } from "#page.ts";
import { UsersPermission } from "#permissions.ts";

export const FakeUsersPage = adminPage({
	contract: FakeUsers,
	permission: UsersPermission,
	route: { path: "/admin/users", title: "Users" },
});
