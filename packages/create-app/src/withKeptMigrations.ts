import { basename, dirname } from "node:path";
import { MIGRATIONS_FOLDER } from "@shivaedev/sql/migration.ts";
import type { Template } from "#template.ts";

// An app's databases have run these files, so their numbers stay taken after the starter has dropped them.
export function withKeptMigrations(before: Template, after: Template): Template {
	const shipped = new Set(after.map((entry) => entry.path));
	const kept = before.filter(({ path }) => basename(dirname(path)) === MIGRATIONS_FOLDER && !shipped.has(path));
	return [...after, ...kept];
}
