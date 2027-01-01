import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { refusedOperations } from "#test/generatorGivens.ts";
import { project } from "#test/project.ts";

const OPERATIONS = "src/modules/refused/operations.ts";

// What an author wrote in an operation, and what generate says about it after the operation's name.
const REFUSALS = {
	deniesLocal: [
		'{ readPolicy: () => Effect.fail(new Doomed({ message: "denied" })), *run() { return yield* Effect.succeed(1); } }',
		`readPolicy fails with Doomed (Doomed), which is declared in ${OPERATIONS}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
	],
	failsDataTagged: [
		'yield* new Busy({ message: "busy" }); return 1;',
		'run fails with Busy (Busy), which is not a Schema class, so the browser cannot decode it; declare it as a Schema tagged error, such as class Busy extends Schema.TaggedError<Busy>()("Busy", { ... })',
	],
	failsFromLibrary: [
		"return yield* Effect.fromOption(Option.none<string>());",
		'run fails with NoSuchElementError of a package, which the browser cannot decode; answer it in run with a failure of your own, such as Effect.catchTag("NoSuchElementError", () => Effect.fail(new NotFound({ message: "..." }))) with NotFound from @shivaedev/errors/taxonomy.ts',
	],
	failsFromPackage: [
		"return yield* stock;",
		"SoldOut in node_modules/@acme/stock/internal.ts cannot be imported by the generated file; export it from a module its package exports",
	],
	failsLocal: [
		'yield* new Doomed({ message: "doomed" }); return 1;',
		`run fails with Doomed (Doomed), which is declared in ${OPERATIONS}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
	],
	failsTwice: [
		"yield* Math.random() > 0.5 ? new Worn({ size: 1 }) : new WornDraft({ page: 1 }); return 1;",
		"run fails with two classes tagged Worn, from src/modules/refused/brands.ts and src/modules/refused/model.ts; raise one of them",
	],
	failsUnexported: [
		'yield* new Hidden({ message: "hidden" }); return 1;',
		"run fails with Hidden (Hidden), which is not an exported class; export its class so the browser can decode it",
	],
	failsUnknown: [
		"yield* soldOut; return 1;",
		"run fails with unknown, which has no _tag; check that the imports behind it exist, since a missing one has this type, or fail with an exported tagged error class instead",
	],
	failsUntagged: [
		'yield* Effect.fail("no"); return 1;',
		"run fails with string, which has no _tag; fail with an exported tagged error class instead",
	],
	localPayload: [
		"{ payload: Draft, *run({ title }) { return yield* Effect.succeed(title); } }",
		`payload uses Draft, which is declared in ${OPERATIONS}; move it to a module the operation imports it from, such as the module's model file`,
	],
	relativePayload: [
		"{ payload: RefusedDraft, *run({ body }) { return yield* Effect.succeed(body); } }",
		`payload imports RefusedDraft by the relative path "./brands.ts" in ${OPERATIONS}; import it through a package import, such as a # specifier, so the generated file can import it too`,
	],
	returnsAliasWithOtherFields: [
		"return yield* Effect.succeed({ dollars: 1 } as TipInDollars);",
		'run returns TipInDollars at success, which has no exact wire form; export one schema for the brand Tip, built with Schema.brand("Tip"), from a module the operation imports',
	],
	returnsAny: [
		'yield* Effect.void; return JSON.parse("{}");',
		"run returns any at success, which has no exact wire form; check that the imports behind it exist, since a missing one has this type, or decode the value with a schema",
	],
	returnsBrand: [
		"return yield* Effect.succeed(1 as NoteId);",
		'run returns NoteId at success, which has no exact wire form; export one schema for the brand NoteId, built with Schema.brand("NoteId"), from a module the operation imports',
	],
	returnsBrandOrNone: [
		'return yield* Effect.succeed<Shelf | "none">("none");',
		'run returns "none" | (string & Brand<"Shelf">) at success, which has no exact wire form; export one schema whose Type is "none" | (string & Brand<"Shelf">), such as Schema.Union([Schema.Literal(...), Shelf]), from a module the operation imports',
	],
	returnsEnum: [
		"return { level: yield* Effect.succeed<Level>(Level.High) };",
		"run returns Level at success.level, which has no exact wire form; return string or number literals instead of an enum",
	],
	returnsHandBranded: [
		'return yield* Effect.succeed("a" as UserId);',
		"run returns UserId at success, which has no exact wire form; return the unbranded type, or build the brand with Schema.brand and export its schema from a module the operation imports",
	],
	returnsLiteralBrandKeys: [
		"return yield* Effect.succeed({} as Record<Letter, number>);",
		"run returns Record<Letter, number> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it",
	],
	returnsLooseOptional: [
		"return yield* Effect.succeed<{ readonly summary?: string | undefined }>({});",
		"run returns string | undefined at success.summary, which has no exact wire form; drop undefined from the optional property summary, so an absent key is the only way to leave it out",
	],
	returnsMap: [
		"return new Map<string, number>();",
		"run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record",
	],
	returnsNullOrUndefined: [
		"return yield* Effect.succeed<null | undefined>(null);",
		"run returns null | undefined at success, which has no exact wire form; return either null or undefined, since the wire carries both as one",
	],
	returnsNumberBrandKeys: [
		"return yield* Effect.succeed<Record<NoteId, string>>({});",
		"run returns Record<NoteId, string> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since JSON keys are strings and the wire cannot check them against a brand that is not a string",
	],
	returnsNumberKeys: [
		"return yield* Effect.succeed<Record<number, string>>({});",
		"run returns Record<number, string> at success, which has no exact wire form; use string keys, or keys of a branded string",
	],
	returnsPartialRecord: [
		"return yield* Effect.succeed<Partial<Record<Shelf, number>>>({});",
		'run returns Partial<Record<string & Brand<"Shelf">, number>> at success, which has no exact wire form; drop Partial and undefined from the record\'s values, so an absent key is the only way to leave a value out',
	],
	returnsPlainClass: [
		"return new Counter();",
		"run returns Counter at success, which has no exact wire form; return a plain object, or make the class a Schema class",
	],
	returnsReadonlyLiteralBrandKeys: [
		'return yield* Effect.succeed<Readonly<Record<Letter | "c", number>>>({ c: 1 });',
		'run returns Readonly<Record<"c" | Letter, number>> at success, which has no exact wire form; key the record by string or a string brand, or return an array of entries, since TypeScript keeps no property for a branded literal key and the wire would drop it',
	],
	returnsRecursive: [
		"return yield* Effect.succeed<Tree>({ children: [] });",
		"run returns Tree at success.children[number], which has no exact wire form; return a type that does not contain itself",
	],
	returnsSeveralIds: [
		'return yield* Effect.succeed<BinId | CrateId>("bin");',
		'run returns "bin" | "crate" | `bin-${string}` | `crate-${string}` at success, which has no exact wire form; export one schema whose Type is "bin" | "crate" | `bin-${string}` | `crate-${string}`, such as Schema.Union([Schema.Literal(...), Schema.TemplateLiteral([...])]), from a module the operation imports',
	],
	returnsStringOrBigint: [
		'return yield* Effect.succeed<string | bigint>("a");',
		"run returns string | bigint at success, which has no exact wire form; return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
	],
	returnsStringOrNumber: [
		'return yield* Effect.succeed<string | number>("a");',
		"run returns string | number at success, which has no exact wire form; return string or number, alone or with boolean, since a NaN or infinite number and a bigint travel as strings and a union with string cannot tell them apart",
	],
	returnsTupleRest: [
		'return yield* Effect.succeed<readonly [string, ...number[]]>(["total", 1, 2]);',
		"run returns readonly [string, ...number[]] at success, which has no exact wire form; use an array, or a tuple of required elements",
	],
	returnsTwiceBranded: [
		'return yield* Effect.succeed("a" as Sku);',
		`run returns string & Brand<"Sku"> at success, which has no exact wire form; export one schema for the brand Sku, not 2: Sku in src/modules/refused/brands.ts and SkuCode in src/modules/refused/model.ts`,
	],
	returnsTwiceExportedId: [
		'return yield* Effect.succeed<CrateId>("crate");',
		'run returns "crate" | `crate-${string}` at success, which has no exact wire form; export one schema whose Type is "crate" | `crate-${string}`, not 2: Crate in src/modules/refused/model.ts and CrateId in src/modules/refused/model.ts',
	],
	returnsTwiceExportedObjectBrand: [
		"return yield* Effect.succeed({ total: 1 } as TwiceComputed);",
		'run returns Computed & Brand<"TwiceComputed"> at success, which has no exact wire form; export one schema for the brand TwiceComputed, not 2: StoredTwice in src/modules/refused/model.ts and TwiceComputed in src/modules/refused/model.ts',
	],
	returnsUndefinedProperty: [
		"return yield* Effect.succeed<{ readonly summary: string | undefined }>({ summary: undefined });",
		"run returns string | undefined at success.summary, which has no exact wire form; return null instead of undefined, or make the property optional",
	],
	returnsUnexportedClass: [
		'return new Secret({ code: "x" });',
		"run returns Secret at success, which has no exact wire form; export the Schema class Secret from its module",
	],
	returnsUnexportedId: [
		'return yield* Effect.succeed<DrawerId>("drawer");',
		'run returns DrawerId at success, which has no exact wire form; export one schema whose Type is "drawer" | `drawer-${string}`, such as Schema.Union([Schema.Literal(...), Schema.TemplateLiteral([...])]), from a module the operation imports',
	],
	returnsUnexportedObjectBrand: [
		"return yield* Effect.succeed({ total: 1 } as HandComputed);",
		'run returns HandComputed at success, which has no exact wire form; export one schema for the brand Hand, built with Schema.brand("Hand"), from a module the operation imports',
	],
	returnsUnexportedTemplate: [
		'return yield* Effect.succeed<`tag-${string}`>("tag-a");',
		"run returns `tag-${string}` at success, which has no exact wire form; export one schema whose Type is `tag-${string}`, such as Schema.TemplateLiteral([...]), from a module the operation imports",
	],
	returnsUnknown: [
		"return yield* Effect.succeed<unknown>(1);",
		"run returns unknown at success, which has no exact wire form; check that the imports behind it exist, since a missing one has this type, or decode the value with a schema",
	],
} as const;

const COMPILE_ERRORS = [
	`${OPERATIONS}:7: error TS2305: Module '"#modules/refused/model.ts"' has no exported member 'soldOut'.`,
	`${OPERATIONS}:81: error TS2769: No overload matches this call.
  The last overload gave the following error.
    Argument of type '{ run(): Generator<Effect.Effect<void, never, never>, any, any>; }' is not assignable to parameter of type 'RunQueryDeclaration<"returnsAny", Void, Effect<void, never, never>, any, NoPolicy, never>'.`,
	"src/modules/refused/model.ts:3: error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.",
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

const MISSING =
	"exports no client module, so the client's module list leaves its module out; export the module as a const built by clientModule from @shivaedev/react/client/module.ts";

// One mistake per file, with what generate says about it.
const FILE_MISTAKES = [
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
	["src/modules/labels/client/admin/module.tsx", "export const labelsAdmin = { routes: () => [] };", MISSING],
	["src/modules/labels/client/module.tsx", "export const labelsModule = { routes: () => [] };", MISSING],
	[
		"src/modules/labels/server/screens.tsx",
		'import { clientModule } from "@shivaedev/react/client/module.ts";\nexport const labelsScreens = clientModule({}, () => ({}));',
		"exports labelsScreens built by clientModule in server code, which the client's module list never imports; move it to the module's client/module.tsx",
	],
	[
		"src/modules/labels/server/admin/countScreen.tsx",
		'import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";\nexport const countScreen = adminScreen(CountPage, { component: Count });',
		"exports countScreen built by adminScreen in server code, which the list of admin screens never imports; move it to the module's client/admin/",
	],
	[
		"src/pages/client/AddressPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const AddressPage = page("/days?day=today", { title: "T", who: "signedIn" });`,
		'AddressPage has an address that nobody can go to; write page("/days", { search: { … } }): what follows ? or # is no part of a page\'s address',
	],
	[
		"src/pages/client/DashedPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const DashedPage = page("/books/:book-id", { title: "T", who: "signedIn" });`,
		"DashedPage has an address that nobody can go to; call :book-id :bookId: a parameter has the name of a variable",
	],
	[
		"src/pages/client/DefaultPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport default page("/default", { title: "T", who: "signedIn" });`,
		"A page is exported as the default, and links go by its name; write `export const NotesPage = page(…)` with a name of its own",
	],
	[
		"src/pages/client/NestedPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const pages = { NestedPage: page("/nested", { title: "T", who: "signedIn" }) };`,
		'page("/nested", …) stands inside of something else, where no address leads to it; write export const … = page("/nested", { … }) and nothing around it',
	],
	[
		"src/pages/client/OwnSchemaPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nfunction id() {}\nexport const OwnSchemaPage = page("/own/:id", { params: { id: id() }, title: "T", who: "signedIn" });`,
		"params of OwnSchemaPage uses id of the same file; move id to a file of its own, such as the module's model.ts, and import it",
	],
	[
		"src/pages/client/RestPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const RestPage = page("/files/*/open", { title: "T", who: "signedIn" });`,
		"RestPage has an address that nobody can go to; let * be the whole last part, such as /files/*",
	],
	[
		"src/pages/client/SlashPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const SlashPage = page("/books/", { title: "T", who: "signedIn" });`,
		'SlashPage has an address that nobody can go to; write page("/books"): each / stands between two parts',
	],
	[
		"src/pages/client/TwicePage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const TwicePage = page("/books/:id/pages/:id", { title: "T", who: "signedIn" });`,
		"TwicePage has an address that nobody can go to; give each parameter a name of its own: :id is there twice",
	],
	[
		"src/pages/client/WholePage.ts",
		`import * as ui from "@shivaedev/client/ui/page.ts";\nexport const WholePage = ui.page("/whole", { title: "T", who: "signedIn" });`,
		'Import page by its name: write import { page } from "@shivaedev/client/ui/page.ts", which is how a page is found',
	],
] as const;

project.it(
	"generate names every operation, module, registration, client module and admin screen it cannot write exactly and what to write instead, and writes nothing for them",
	[refusedOperations(REFUSALS)],
	function* ({ generates, writes }) {
		yield* writes(Object.fromEntries(FILE_MISTAKES.map(([file, text]) => [file, `${text}\n`])));

		const { files, problems } = yield* generates();
		yield* outcomes([
			["what was written", Object.keys(files), []],
			...Object.entries(REFUSALS).map(([operation, [, message]]) => {
				const said = problems.find((problem) => problem.startsWith(`refused.${operation}:`) || problem.startsWith(`refused.${operation} `));
				return [operation, said?.replace(/^\S+ /u, "") ?? "no message", message] as const;
			}),
			...Object.entries(MODULE_REFUSALS).map(([label, message]) => [label, problems.includes(message), true] as const),
			["registrations and client modules", problems.slice(-FILE_MISTAKES.length), FILE_MISTAKES.map(([file, , refusal]) => `${file}: ${refusal}`)],
			["generate again, with nothing repaired", () => generates(), { problems }],
			["what the compiler says of the files behind them", problems.filter((problem) => problem.includes("error TS")), COMPILE_ERRORS],
			[
				"messages",
				problems.length,
				COMPILE_ERRORS.length + Object.keys(REFUSALS).length + Object.keys(MODULE_REFUSALS).length + FILE_MISTAKES.length,
			],
		]);
	},
);
