import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

const ONE_HOUR_IN_SECONDS = 3600;
const visitorRole = role("visitor", []);

// Nobody signs in with a password here: a visitor who draws the flower becomes a guest, and every guest has the same role without extra permissions.
export const AppAuth = defineAuth({
	defaultRole: visitorRole.name,
	guests: { name: "Visitor", role: visitorRole.name },
	// Counted for each IP address. Platform allows 5 new guests an hour, too few for an office where everybody shares one address.
	options: { rateLimit: { customRules: { "/sign-in/anonymous": { max: 100, window: ONE_HOUR_IN_SECONDS } } } },
	roles: roleSet(visitorRole),
});
