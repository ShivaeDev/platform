import { CREDENTIAL_MODEL } from "#test/credentialModel.ts";
import { moduleWith } from "#test/moduleWith.ts";

const PREAMBLE = `import { Effect, Option, Redacted } from "effect";
import { Account, Folder, Grant, Session } from "#modules/accounts/holders.ts";
import { Credential } from "#modules/accounts/model.ts";

const stored = Effect.succeed(new Credential({ digest: Redacted.make("digest-a"), id: 1, owner: "alice" }));
`;

// A module whose operations read a stored credential into row and return what the story says.
export function accountsModule(returned: Readonly<Record<string, string>>): Readonly<Record<string, string>> {
	const operations = Object.fromEntries(
		Object.entries(returned).map(([operation, value]) => [operation, `const row = yield* stored;\n\t\treturn ${value};`]),
	);
	return {
		...moduleWith("accounts", { operations, preamble: PREAMBLE, wire: "none" }),
		"src/modules/accounts/holders.ts": `import { Schema } from "effect";
import { Credential } from "#modules/accounts/model.ts";

export class Account extends Schema.Class<Account>("Account")({ credentials: Schema.Array(Credential), name: Schema.String }) {}

export class Session extends Schema.Class<Session>("Session")({ tokens: Schema.Record(Schema.String, Schema.RedactedFromValue(Schema.String)) }) {}

export class Grant extends Schema.Class<Grant>("Grant")({
	refresh: Schema.Option(Schema.RedactedFromValue(Schema.String)),
	scope: Schema.String,
}) {}

interface FolderEncoded {
	readonly children: readonly FolderEncoded[];
	readonly key: string;
	readonly name: string;
}

// A folder holds folders of its own kind, so its fields lead back to itself before they reach the key.
export class Folder extends Schema.Class<Folder>("Folder")({
	children: Schema.Array(Schema.suspend((): Schema.Codec<Folder, FolderEncoded> => Folder)),
	key: Schema.RedactedFromValue(Schema.String),
	name: Schema.String,
}) {}
`,
		"src/modules/accounts/model.ts": CREDENTIAL_MODEL,
	};
}
