import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { ReadUsers } from "@shivaedev/admin/permissions.ts";
import { DeleteUsers } from "@shivaedev/identity/roles.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

const Guest = role("guest", []);
export const Access = roleSet(role("user", []), Guest, role("owner", [ReadUsers, DeleteUsers]));

export const appAuth = defineAuth({
	defaultRole: "user",
	guests: { name: "Guest", role: Guest.name },
	options: { emailAndPassword: { enabled: true }, logger: { disabled: true } },
	roles: Access,
});

export const TEAM = { ada: "user", bob: "user", carol: "owner" } as const;
export type Person = keyof typeof TEAM;
