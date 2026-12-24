import { username } from "better-auth/plugins";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { Access } from "#test/Access.ts";

const signIn = { emailAndPassword: { enabled: true }, logger: { disabled: true } } as const;

export const appAuth = defineAuth({ defaultRole: "user", options: signIn, roles: Access });

// An app that strangers may try: whoever tries it has the role of its users.
export const guestAuth = defineAuth({ defaultRole: "user", guests: { name: "Guest", role: "user" }, options: signIn, roles: Access });

// An app that came with its own user table maps every column the admin pages read, and lets people choose usernames.
export const renamedAuth = defineAuth({
	defaultRole: "user",
	options: {
		...signIn,
		plugins: [username()],
		user: {
			additionalFields: { role: { fieldName: "accessRole", type: "string" } },
			fields: { createdAt: "registeredAt", email: "contactEmail", name: "displayName", updatedAt: "modifiedAt" },
			modelName: "users",
		},
	},
	roles: Access,
});
