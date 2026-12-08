// Identity wraps every auth migration it generates in this DO block, which marks the file as auth storage.
export const authStorage = {
	file: {
		content: [
			"do $auth_migration$",
			"begin",
			'CREATE TABLE "user" (id text, email text, emailVerified boolean);',
			"CREATE TABLE account (id text, accountId text, providerId text, userId text);",
			"CREATE TABLE session (id text, token text, userId text, expiresAt timestamp);",
			"CREATE TABLE verification (id text, identifier text, value text, expiresAt timestamp);",
			"end;",
			"$auth_migration$;",
		].join("\n"),
		path: "src/server/migrations/0001_auth.sql",
	},
};
