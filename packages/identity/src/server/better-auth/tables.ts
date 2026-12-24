import type { BetterAuthOptions } from "better-auth";
import { getAuthTables } from "better-auth/db";

export type AuthTableOptions = Pick<BetterAuthOptions, "user" | "account" | "session" | "verification" | "plugins">;

// The app may give Better Auth's tables and columns names of its own.
export function authTable(options: Omit<BetterAuthOptions, "database">, model: string) {
	const table = getAuthTables(options)[model];
	return {
		column: (name: string) => table?.fields[name]?.fieldName ?? name,
		has: (name: string) => table?.fields[name] !== undefined,
		table: table?.modelName ?? model,
	};
}

export function tables(options: AuthTableOptions = {}) {
	const account = authTable(options, "account");
	const session = authTable(options, "session");
	const user = authTable(options, "user");
	const verification = authTable(options, "verification");
	return {
		account: {
			accountId: account.column("accountId"),
			idToken: account.column("idToken"),
			password: account.column("password"),
			providerId: account.column("providerId"),
			table: account.table,
			userId: account.column("userId"),
		},
		session: {
			createdAt: session.column("createdAt"),
			expiresAt: session.column("expiresAt"),
			table: session.table,
			updatedAt: session.column("updatedAt"),
			userId: session.column("userId"),
		},
		user: {
			createdAt: user.column("createdAt"),
			// Better Auth's username plugin adds displayUsername and username; without it the user table has neither.
			displayUsername: user.has("displayUsername") ? user.column("displayUsername") : undefined,
			email: user.column("email"),
			emailVerified: user.column("emailVerified"),
			isAnonymous: user.has("isAnonymous") ? user.column("isAnonymous") : undefined,
			name: user.column("name"),
			role: user.column("role"),
			table: user.table,
			updatedAt: user.column("updatedAt"),
			username: user.has("username") ? user.column("username") : undefined,
		},
		verification: {
			createdAt: verification.column("createdAt"),
			expiresAt: verification.column("expiresAt"),
			identifier: verification.column("identifier"),
			table: verification.table,
			updatedAt: verification.column("updatedAt"),
			value: verification.column("value"),
		},
	};
}
