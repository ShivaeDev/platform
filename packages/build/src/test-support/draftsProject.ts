export const AUTHOR = "src/modules/drafts/author.ts";

export const AUTHOR_FILE: Readonly<Record<string, string>> = {
	[AUTHOR]: `import { Schema } from "effect";

export const AuthorFields = { author: Schema.String };

export class AuthorGone extends Schema.TaggedError<AuthorGone>()("AuthorGone", { author: Schema.String }) {}

export interface Author {
	readonly name: string;
}

export type AuthorKey = "email" | "phone";
`,
};

function operation(name: string, body: string, payload = "{}"): string {
	return `
export const ${name} = command("${name[0]?.toLowerCase()}${name.slice(1)}", {
	payload: ${payload},
	*run() {
		yield* Effect.void;
		${body}
	},
});
`;
}

function moduleFile(name: string, exportName: string, operations: string, file: string): string {
	return `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { ${operations} } from "#modules/${name}/${file}.ts";

export const ${exportName} = defineModule({ name: "${name}", operations: [${operations}], wire: {} });
`;
}

// Written the way an author works from the operation down: author.ts is the file they mean to write next.
export const DRAFTS_PROJECT: Readonly<Record<string, string>> = {
	"src/modules/drafts/byline.ts": `export type { Author as Writer } from "#modules/drafts/author.ts";
`,
	"src/modules/drafts/drafts.ts": moduleFile("drafts", "Drafts", "Sign, Read, Shelve, Reach, Remove, Rename, Count, Trim", "operations"),
	"src/modules/drafts/operations.ts": `import { Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { type Author, AuthorFields, type AuthorGone, type AuthorKey } from "#modules/drafts/author.ts";
import type { Writer } from "#modules/drafts/byline.ts";

interface Named extends Author {
	readonly pen?: string;
}

interface Signed extends Named {
	readonly title: string;
}

interface Shelf {
	readonly drafts: readonly { readonly writer: Writer }[];
}

const author: Author = { name: "Ada" };
const signed: Signed = { name: "Ada", title: "Draft" };
const shelf: Shelf = { drafts: [{ writer: author }] };
const removal: Effect.Effect<number, AuthorGone> = Effect.succeed(1);
const trimmed: Omit<{ readonly drafts: number; readonly name: string }, keyof Author> = { drafts: 1 };
const reach: Record<AuthorKey, string> = { email: "ada@example.com", phone: "1" };
${operation("Sign", "return signed;")}${operation("Read", "return author;")}${operation("Shelve", "return shelf;")}${operation("Reach", "return reach;")}${operation("Remove", "return yield* removal;")}${operation("Rename", "return 1;", "AuthorFields")}${operation("Count", "return author.name.length > 1 ? 1 : 2;")}${operation("Trim", "return trimmed;")}`,
};

export const LEVEL_FILE: Readonly<Record<string, string>> = {
	"src/modules/tallies/level.ts": "export interface Level {\n\treadonly high: number;\n}\n",
};

// Nothing the client reads names level.ts: only the type check knows that tallyOf's answer depends on it.
export const TALLIES_PROJECT: Readonly<Record<string, string>> = {
	"src/modules/tallies/operations.ts": `import { Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import type { Level } from "#modules/tallies/level.ts";

function tallyOf(): Level extends { readonly high: number } ? "high" : "low" {
	return "high";
}
${operation("Tally", "return tallyOf();")}`,
	"src/modules/tallies/tallies.ts": moduleFile("tallies", "Tallies", "Tally", "operations"),
};
