import { Users } from "#generated/Users.ts";

export const UsersPage = {
	contract: Users,
	detail: { path: "/admin/users/$userId", title: "Person" },
	path: "/admin/users",
	title: "People",
} as const;
