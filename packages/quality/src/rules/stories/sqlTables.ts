// A name in a schema of its own, such as agents.session, is another table.
export const TABLE = String.raw`(?:"[^"]+"|[\w$]+)(?!\.)`;

// What names no table: comments, strings, and a foreign key to a user that cascades or clears when the user goes.
const ASIDE = /--[^\n]*|'[^']*'|\breferences\s+"user"\s*\(\s*"?id"?\s*\)\s*on\s+delete\s+(?:cascade|set\s+null)/giu;
const TABLES = new RegExp(
	String.raw`\b(?:from|into|join|on|references|table|truncate(?:\s+table)?|update)\s+(?:if\s+exists\s+)?(${TABLE}(?:\s*,\s*${TABLE})*)`,
	"giu",
);

export function sqlTables(text: string): readonly string[] {
	return [...text.replaceAll(ASIDE, " ").matchAll(TABLES)].flatMap(([, names = ""]) => names.replaceAll('"', "").split(/\s*,\s*/u));
}
