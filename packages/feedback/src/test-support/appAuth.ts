import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { ReadErrors, ReadUsers } from "@shivaedev/admin/permissions.ts";
import { DeleteUsers } from "@shivaedev/identity/roles.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const Access = roleSet(role("user", []), role("guest", []), role("owner", [ReadErrors, ReadUsers, DeleteUsers]));
export const appAuth = defineAuth({
	defaultRole: "user",
	guests: { name: "Guest", role: "guest" },
	options: { emailAndPassword: { enabled: true }, logger: { disabled: true } },
	roles: Access,
});

export const TEAM = { ada: "owner", bob: "user" } as const;
export type Person = keyof typeof TEAM;
