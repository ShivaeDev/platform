import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { refusedModules, serverWithoutAppModule, storedCredentialsReturned } from "#test/generatorGivens.ts";
import { notesApplication, project } from "#test/project.ts";

const LISTS = {
	admin: "src/generated/client/adminScreens.ts",
	client: "src/generated/client/modules.ts",
	server: "src/generated/server/modules.ts",
} as const;
const OPERATIONS = "src/modules/refused/operations.ts";

const REFUSALS = {
	deniesLocal: `refused.deniesLocal: readPolicy fails with Doomed (Doomed), which is declared in ${OPERATIONS}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
	failsDataTagged:
		'refused.failsDataTagged: run fails with Busy (Busy), which is not a Schema class, so the browser cannot decode it; declare it as a Schema tagged error, such as class Busy extends Schema.TaggedError<Busy>()("Busy", { ... })',
	failsFromLibrary:
		'refused.failsFromLibrary: run fails with NoSuchElementError of a package, which the browser cannot decode; answer it in run with a failure of your own, such as Effect.catchTag("NoSuchElementError", () => Effect.fail(new NotFound({ message: "..." }))) with NotFound from @shivaedev/errors/taxonomy.ts',
	failsFromPackage:
		"refused.failsFromPackage: SoldOut in node_modules/@acme/stock/internal.ts cannot be imported by the generated file; export it from a module its package exports",
	failsLocal: `refused.failsLocal: run fails with Doomed (Doomed), which is declared in ${OPERATIONS}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
	failsTwice:
		"refused.failsTwice: run fails with two classes tagged Worn, from src/modules/refused/shared.ts and src/modules/refused/payloads.ts; raise one of them",
	failsUnexported:
		"refused.failsUnexported: run fails with Hidden (Hidden), which is not an exported class; export its class so the browser can decode it",
	failsUnknown:
		"refused.failsUnknown: run fails with unknown, which has no _tag; check that the imports behind it exist, since a missing one has this type, or fail with an exported tagged error class instead",
	failsUntagged: "refused.failsUntagged: run fails with string, which has no _tag; fail with an exported tagged error class instead",
	localPayload: `refused.localPayload payload uses Draft, which is declared in ${OPERATIONS}; move it to a module the operation imports it from, such as the module's model file`,
	relativePayload: `refused.relativePayload payload imports RefusedDraft by the relative path "./payloads.ts" in ${OPERATIONS}; import it through a package import, such as a # specifier, so the generated file can import it too`,
	returnsAliasWithOtherFields:
		'refused.returnsAliasWithOtherFields: run returns TipInDollars at success, which has no exact wire form; export one schema for the brand Tip, built with Schema.brand("Tip"), from a module the operation imports',
	returnsAny:
		"refused.returnsAny: run returns any at success, which has no exact wire form; check that the imports behind it exist, since a missing one has this type, or decode the value with a schema",
	returnsBrand:
		'refused.returnsBrand: run returns NoteId at success, which has no exact wire form; export one schema for the brand NoteId, built with Schema.brand("NoteId"), from a module the operation imports',
	returnsBrandOrNone:
		'refused.returnsBrandOrNone: run returns "none" | (string & Brand<"Shelf">) at success, which has no exact wire form; export one schema whose Type is "none" | (string & Brand<"Shelf">), such as Schema.Union([Schema.Literal(...), Shelf]), from a module the operation imports',
	returnsEnum:
		"refused.returnsEnum: run returns Level at success.level, which has no exact wire form; return string or number literals instead of an enum",
	returnsHandBranded:
		"refused.returnsHandBranded: run returns UserId at success, which has no exact wire form; return the unbranded type, or build the brand with Schema.brand and export its schema from a module the operation imports",
	returnsLiteralBrandKeys:
		"refused.returnsLiteralBrandKeys: run returns Record<Letter, number> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it",
	returnsLooseOptional:
		"refused.returnsLooseOptional: run returns string | undefined at success.summary, which has no exact wire form; drop undefined from the optional property summary, so an absent key is the only way to leave it out",
	returnsMap:
		"refused.returnsMap: run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record",
	returnsNullOrUndefined:
		"refused.returnsNullOrUndefined: run returns null | undefined at success, which has no exact wire form; return either null or undefined, since the wire carries both as one",
	returnsNumberBrandKeys:
		"refused.returnsNumberBrandKeys: run returns Record<NoteId, string> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since JSON keys are strings and the wire cannot check them against a brand that is not a string",
	returnsNumberKeys:
		"refused.returnsNumberKeys: run returns Record<number, string> at success, which has no exact wire form; use string keys, or keys of a branded string",
	returnsPartialRecord:
		'refused.returnsPartialRecord: run returns Partial<Record<string & Brand<"Shelf">, number>> at success, which has no exact wire form; drop Partial and undefined from the record\'s values, so an absent key is the only way to leave a value out',
	returnsPlainClass:
		"refused.returnsPlainClass: run returns Counter at success, which has no exact wire form; return a plain object, or make the class a Schema class",
	returnsReadonlyLiteralBrandKeys:
		'refused.returnsReadonlyLiteralBrandKeys: run returns Readonly<Record<"c" | Letter, number>> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it',
	returnsRecursive:
		"refused.returnsRecursive: run returns Tree at success.children[number], which has no exact wire form; return a type that does not contain itself",
	returnsSeveralIds:
		'refused.returnsSeveralIds: run returns "bin" | "crate" | `bin-${string}` | `crate-${string}` at success, which has no exact wire form; export one schema whose Type is "bin" | "crate" | `bin-${string}` | `crate-${string}`, such as Schema.Union([Schema.Literal(...), Schema.TemplateLiteral([...])]), from a module the operation imports',
	returnsStringOrBigint:
		"refused.returnsStringOrBigint: run returns string | bigint at success, which has no exact wire form; return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
	returnsStringOrNumber:
		"refused.returnsStringOrNumber: run returns string | number at success, which has no exact wire form; return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
	returnsTupleRest:
		"refused.returnsTupleRest: run returns readonly [string, ...number[]] at success, which has no exact wire form; use an array, or a tuple of required elements",
	returnsTwiceBranded: `refused.returnsTwiceBranded: run returns string & Brand<"Sku"> at success, which has no exact wire form; export one schema for the brand Sku, not 2: SkuCode in src/modules/refused/payloads.ts and Sku in src/modules/refused/shared.ts`,
	returnsTwiceExportedId:
		'refused.returnsTwiceExportedId: run returns "crate" | `crate-${string}` at success, which has no exact wire form; export one schema whose Type is "crate" | `crate-${string}`, not 2: Crate in src/modules/refused/idSchemas.ts and CrateId in src/modules/refused/idSchemas.ts',
	returnsTwiceExportedObjectBrand:
		'refused.returnsTwiceExportedObjectBrand: run returns Computed & Brand<"TwiceComputed"> at success, which has no exact wire form; export one schema for the brand TwiceComputed, not 2: StoredTwice in src/modules/refused/branded.ts and TwiceComputed in src/modules/refused/branded.ts',
	returnsUndefinedProperty:
		"refused.returnsUndefinedProperty: run returns string | undefined at success.summary, which has no exact wire form; return null instead of undefined, or make the property optional",
	returnsUnexportedClass:
		"refused.returnsUnexportedClass: run returns Secret at success, which has no exact wire form; export the Schema class Secret from its module",
	returnsUnexportedId:
		'refused.returnsUnexportedId: run returns DrawerId at success, which has no exact wire form; export one schema whose Type is "drawer" | `drawer-${string}`, such as Schema.Union([Schema.Literal(...), Schema.TemplateLiteral([...])]), from a module the operation imports',
	returnsUnexportedObjectBrand:
		'refused.returnsUnexportedObjectBrand: run returns HandComputed at success, which has no exact wire form; export one schema for the brand Hand, built with Schema.brand("Hand"), from a module the operation imports',
	returnsUnexportedTemplate:
		"refused.returnsUnexportedTemplate: run returns `tag-${string}` at success, which has no exact wire form; export one schema whose Type is `tag-${string}`, such as Schema.TemplateLiteral([...]), from a module the operation imports",
	returnsUnknown:
		"refused.returnsUnknown: run returns unknown at success, which has no exact wire form; check that the imports behind it exist, since a missing one has this type, or decode the value with a schema",
} as const;

const COMPILE_ERRORS = [
	`${OPERATIONS}:6: error TS2305: Module '"#modules/refused/shared.ts"' has no exported member 'soldOut'.`,
	`${OPERATIONS}:60: error TS2769: No overload matches this call.
  The last overload gave the following error.
    Argument of type '{ reads: () => ListKey<"shared">[]; run(): Generator<Effect.Effect<void, never, never>, any, any>; }' is not assignable to parameter of type 'RunQueryDeclaration<"returnsAny", Void, Effect<void, never, never>, any, never, never>'.`,
	"src/modules/refused/shared.ts:6: error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.",
];

const MODULE_REFUSALS = {
	"a module not exported": "hidden: export the module as a const, such as export const Hidden = defineModule(...)",
	"a module outside src":
		"lib/outside.ts: defines a module outside src; move it under src, since its generated file goes to src/generated/<its path under src>",
	"two modules in one file": "src/modules/refused/twice.ts: defines 2 modules; define exactly one module per file",
} as const;

const APP_MODULE = 'import type { AppModule } from "@shivaedev/server/AppModule.ts";\n';
const MARK = "write `satisfies AppModule` after its object, with AppModule imported from @shivaedev/server/AppModule.ts";
const UNMARKED = `names what it serves but is not written \`satisfies AppModule\`, so the server's module list leaves it out; ${MARK}`;
const TYPED =
	"is typed as AppModule, which leaves it out of the server's module list and loses its module's services; write `satisfies AppModule` after its object instead";

// One mistake per file, with what generate says about it.
const REGISTRATION_MISTAKES = [
	[
		"src/modules/billing/server/registration.ts",
		'export const billing = { group: Billing, handlers: Billing.handlers, name: "billing" };',
		`billing ${UNMARKED}`,
	],
	["src/modules/drafts/server/registration.ts", "export const drafts = { module: served(Drafts), services: Drafts.layer };", `drafts ${UNMARKED}`],
	["src/modules/labels/server/registration.ts", `${APP_MODULE}export const labels: AppModule = { module: Labels };`, `labels ${TYPED}`],
	["src/modules/members/server/registration.ts", `${APP_MODULE}export const members = { module: Members } as AppModule;`, `members ${TYPED}`],
	[
		"src/modules/reports/server/registration.ts",
		"export const reports = registration(Reports);",
		"exports no registration written `satisfies AppModule`, so the server's module list leaves its module out; export the registration as a const written `satisfies AppModule`, with AppModule imported from @shivaedev/server/AppModule.ts",
	],
	["src/server/search.ts", "export const search = { module: Search };", `search ${UNMARKED}`],
	[
		"src/server/usage.ts",
		"export const usage = { admin: Usage.admin };",
		`usage carries admin, a part of a registration, but is not written \`satisfies AppModule\`, so the server's module list leaves it out; ${MARK}, or, when it is no registration, rename its admin key or stop exporting it`,
	],
	["src/shared/exports.ts", "export const exports = { module: Exports, services: Exports.layer };", `exports ${UNMARKED}`],
] as const;

const MISSING =
	"exports no client module, so the client's module list leaves its module out; export the module as a const built by clientModule from @shivaedev/react/client/module.ts";

const CLIENT_MODULE_MISTAKES = [
	["src/modules/labels/client/admin/module.tsx", "export const labelsAdmin = { routes: () => [] };", MISSING],
	["src/modules/labels/client/module.tsx", "export const labelsModule = { routes: () => [] };", MISSING],
	[
		"src/modules/labels/server/screens.tsx",
		'import { clientModule } from "@shivaedev/react/client/module.ts";\nexport const labelsScreens = clientModule({}, () => ({}));',
		"exports labelsScreens built by clientModule in server code, which the client's module list never imports; move it to the module's client/module.tsx",
	],
] as const;

const ADMIN_SCREEN_MISTAKES = [
	[
		"src/modules/labels/server/admin/countScreen.tsx",
		'import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";\nexport const countScreen = adminScreen(CountPage, { component: Count });',
		"exports countScreen built by adminScreen in server code, which the list of admin screens never imports; move it to the module's client/admin/",
	],
] as const;

const INSTEAD = "which never leaves the server; return a public shape without that field, such as an object of the fields the browser needs";

const REDACTED = {
	returnsAccount: `accounts.returnsAccount: run returns a Redacted value at success.credentials[number].digest, a field of the Schema class Account, ${INSTEAD}`,
	returnsFolder: `accounts.returnsFolder: run returns a Redacted value at success.key, a field of the Schema class Folder, ${INSTEAD}`,
	returnsGrant: `accounts.returnsGrant: run returns a Redacted value at success.refresh.value, a field of the Schema class Grant, ${INSTEAD}`,
	returnsMaybeToken: `accounts.returnsMaybeToken: run returns a Redacted value at success.token<Some>, ${INSTEAD}`,
	returnsNullableToken: `accounts.returnsNullableToken: run returns a Redacted value at success.token, ${INSTEAD}`,
	returnsRow: `accounts.returnsRow: run returns a Redacted value at success.digest, a field of the Schema class Credential, ${INSTEAD}`,
	returnsRows: `accounts.returnsRows: run returns a Redacted value at success.rows[number].digest, a field of the Schema class Credential, ${INSTEAD}`,
	returnsSession: `accounts.returnsSession: run returns a Redacted value at success.tokens[string], a field of the Schema class Session, ${INSTEAD}`,
	returnsSignIn: `accounts.returnsSignIn: run returns a Redacted value at success<_tag: Signed>.token, ${INSTEAD}`,
	returnsToken: `accounts.returnsToken: run returns a Redacted value at success.session.tokens[number], ${INSTEAD}`,
} as const;

project.it(
	"generate names every operation, module, registration, client module and admin screen it cannot write exactly and what to write instead, and writes nothing for them",
	[refusedModules()],
	function* ({ generates, writes }) {
		const mistakes = [...REGISTRATION_MISTAKES, ...CLIENT_MODULE_MISTAKES, ...ADMIN_SCREEN_MISTAKES];
		yield* writes(Object.fromEntries(mistakes.map(([file, text]) => [file, `${text}\n`])));

		const { files, problems } = yield* generates();
		yield* outcomes([
			[
				"what was written",
				files,
				{ "src/generated/modules/refused/refused.ts": "refused", [LISTS.admin]: "refused", [LISTS.client]: "refused", [LISTS.server]: "refused" },
			],
			...Object.entries(REFUSALS).map(
				([operation, message]) =>
					[
						operation,
						problems.find((problem) => problem.startsWith(`refused.${operation}:`) || problem.startsWith(`refused.${operation} `)) ?? "no message",
						message,
					] as const,
			),
			...Object.entries(MODULE_REFUSALS).map(([label, message]) => [label, problems.includes(message), true] as const),
			["registrations and client modules", problems.slice(-mistakes.length), mistakes.map(([file, , refusal]) => `${file}: ${refusal}`)],
			["generate again, with nothing repaired", () => generates(), { problems }],
			["what the compiler says of the files behind them", problems.filter((problem) => problem.includes("error TS")), COMPILE_ERRORS],
			["messages", problems.length, COMPILE_ERRORS.length + Object.keys(REFUSALS).length + Object.keys(MODULE_REFUSALS).length + mistakes.length],
		]);
	},
);

project.it(
	"generate shows the compile errors behind an operation it cannot read first, and how to write one whose run is an arrow",
	[notesApplication()],
	function* ({ generates, writes }) {
		yield* writes({
			"src/modules/notes/create.ts": `import { Effect, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { notes } from "#modules/notes/model.ts";
import { NotesStore } from "#modules/notes/store.ts";

export const Create = command("create", {
	invalidates: () => [notes.list],
	payload: { title: Schema.String },
	run: ({ title }) => Effect.flatMap(NotesStore, (store) => store.insert(title)),
});
`,
			"src/modules/notes/list.ts": `import { query } from "@shivaedev/contract/operation.ts";
import { notes } from "#modules/notes/model.ts";
import { NotesStore } from "#modules/notes/store.ts";

export const List = query("list", {
	reads: () => [notes.list],
	*run() {
		const store = yield* NotesStore;
		return yield* store.everyNote();
	},
});
`,
		});

		const { problems } = yield* generates();
		yield* outcomes([
			[
				"the operation whose run is an arrow",
				problems.find((problem) => problem.startsWith("notes.create:")),
				"notes.create: run is not a generator method; write it as *run(payload) { ... } and yield* the effects it needs",
			],
			[
				"the mistake in the other operation",
				problems.filter((problem) => problem.includes("TS2339")).map((problem) => problem.split(" on type")[0]),
				["src/modules/notes/list.ts:9: error TS2339: Property 'everyNote' does not exist"],
			],
			[
				"what follows from a mistake before the mistake",
				problems.slice(problems.findIndex((problem) => problem.startsWith("notes."))).filter((problem) => problem.includes("error TS")),
				[],
			],
		]);
	},
);

project.it(
	"generate refuses each operation whose success holds a Redacted at any depth, naming the field, so no stored secret gets a way to the browser",
	[storedCredentialsReturned()],
	function* ({ generates }) {
		const { files, problems } = yield* generates();

		yield* outcomes([
			["the accounts client", files, { "src/generated/modules/accounts/accounts.ts": "refused" }],
			["the refusals", problems.toSorted(), Object.values(REDACTED).toSorted()],
		]);
	},
);

project.it(
	"an installed server without an AppModule to read stops generate, naming that file, before a registration can be left out in silence",
	[notesApplication(), serverWithoutAppModule()],
	function* ({ generates, writes }) {
		yield* writes({ "src/server/modules.ts": 'export { modules } from "#generated/server/modules.ts";\n' });

		yield* outcomes([
			[
				"generate",
				() => generates(),
				{
					files: { [LISTS.server]: "refused" },
					problems: [
						"node_modules/@shivaedev/server/src/AppModule.ts: declares no AppModule type alias with a property every form of registration may carry, so the generator cannot refuse a registration written without `satisfies AppModule`; install @shivaedev/server and @shivaedev/build from the same Platform release",
					],
				},
			],
		]);
	},
);
