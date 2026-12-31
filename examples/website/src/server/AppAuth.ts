import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

const Visitor = role("visitor", []);

export const AppAuth = defineAuth({
	defaultRole: Visitor.name,
	guests: { name: "Visitor", role: Visitor.name },
	// A whole office shares one address, so more than the usual five may come from it.
	options: { rateLimit: { customRules: { "/sign-in/anonymous": { max: 100, window: 3600 } } } },
	roles: roleSet(Visitor),
});
