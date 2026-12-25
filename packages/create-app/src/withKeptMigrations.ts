import { basename, dirname } from "node:path";
import * as Base64 from "effect/encoding/Base64";
import { MIGRATIONS_FOLDER } from "@shivaedev/sql/migration.ts";
import { bytesOf } from "#fileContent.ts";
import type { Template } from "#template.ts";

// The statement that its import from `@shivaedev/rate-limit` ran, which that package no longer has.
const AUTH_EMAIL_LIMITS = `import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql\`create table rate_limit_windows (
		key text primary key,
		count bigint not null,
		expires_at double precision not null
	)\`;
});
`;

// An app's databases have run these files, so their numbers stay taken after the starter has dropped them.
export function withKeptMigrations(before: Template, after: Template): Template {
	const shipped = new Set(after.map((entry) => entry.path));
	const kept = before.filter(({ path }) => basename(dirname(path)) === MIGRATIONS_FOLDER && !shipped.has(path));
	return [
		...after,
		...kept.map((entry) =>
			entry.path === "src/server/migrations/0005_auth_email_limits.ts" ? { ...entry, content: Base64.encode(bytesOf(AUTH_EMAIL_LIMITS)) } : entry,
		),
	];
}
